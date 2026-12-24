"""Opt-in live evaluation against fictional local policies. Never overwrite a run."""
import argparse
import csv
import json
import os
from pathlib import Path
from statistics import median
from time import perf_counter

import httpx
from dotenv import dotenv_values

from ai.embeddings import embed
from ai.generate import generate
from ai.index import IndexedChunk, Passage, index_pdf
from ai.pipeline import answer
from ai.retrieve import LocalSearch

ROOT = Path(__file__).resolve().parents[2]


def load_cases(dataset='questions'):
    with Path(__file__).with_name(dataset + ".csv").open(encoding="utf-8-sig", newline="") as f:
        cases = list(csv.DictReader(f))
    if len(cases) != 10 or len({c["id"] for c in cases}) != 10:
        raise ValueError("Expected ten distinct cases.")
    if sum(c["kind"] == "answer" for c in cases) != 6:
        raise ValueError("Expected six supported questions.")
    return cases


class RecordedSearch(LocalSearch):
    def search(self, workspace_id, vector, limit):
        hits = super().search(workspace_id, vector, limit)
        self.scores = [(m.passage.file, m.passage.page, round(m.score, 4)) for m in hits]
        return hits


def correct(case, result, status):
    if case["kind"] != "answer":
        return (result["mode"] == "escalate" and not result["sources"]
                and status in ("local", "model-escalate"))
    source = {"file": "policy.pdf", "page": int(case["page"]), "excerpt": case["expected"]}
    return (status == "live" and result["mode"] == "answer"
            and result["text"] == case["expected"] and result["sources"] == [source])


def evaluate(case, rows, config):
    store = case["workspace"]
    provider = case["provider"]
    if extra := case["additional_policy"]:
        passage = Passage(store, "supplement", "supplement.txt", 1, extra)
        rows = rows + [IndexedChunk(passage, embed([extra])[0].tolist())]
    search = RecordedSearch(rows, frozenset({store}))
    status = "local"

    def complete(prompt):
        nonlocal status
        status = "provider-error"
        try:
            raw = generate(prompt, provider)
            parsed = json.loads(raw)
        except httpx.HTTPStatusError as exc:
            status = f"HTTP {exc.response.status_code}"
            raise
        except (ValueError, TypeError):
            status = "invalid-response-or-config"
            return ""
        status = "model-escalate" if isinstance(parsed, dict) and parsed.get("escalate") is True else "live"
        return raw

    start = perf_counter()
    result = answer(case["question"], workspace_id=store, store=search, complete=complete)
    elapsed = round((perf_counter() - start) * 1000, 2)
    return {**case, "model": config[provider.upper() + "_MODEL"], "status": status,
            "ms": elapsed, "retrieval": search.scores, **result,
            "passed": correct(case, result, status)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--dataset", choices=["questions", "independent"], default="questions")
    parser.add_argument("--case", help="Retest a single frozen case ID")
    args = parser.parse_args()
    cases = load_cases(args.dataset)
    if args.case:
        cases = [case for case in cases if case["id"] == args.case]
        if not cases:
            parser.error("Unknown case ID.")
    config = {**os.environ, **dotenv_values(ROOT / ".env")}
    for provider in ("GEMINI", "GROQ"):
        if not all(config.get(provider + suffix) for suffix in ("_API_KEY", "_MODEL")):
            parser.error(f"Missing {provider} configuration.")
    if args.output.exists():
        parser.error("Choose a new output path.")
    rows = []
    for name in ("north", "south"):
        pdf = (ROOT / "data" / "samples" / name / "policy.pdf").read_bytes()
        rows.extend(index_pdf(pdf, workspace_id=name, document_id=name, file="policy.pdf"))
    results = []
    with args.output.open("x", encoding="utf-8") as f:
        for case in cases:
            record = evaluate(case, rows, config)
            print(json.dumps(record), file=f, flush=True)
            print(*(record[k] for k in ("id", "status", "mode", "ms", "passed")), flush=True)
            results.append(record)
    print("Passed", sum(r["passed"] for r in results), f"of {len(results)}. Median ms",
          median(r["ms"] for r in results))


if __name__ == "__main__":
    main()
