import json
from pathlib import Path
from statistics import median

from ai.evaluation.run import correct, load_cases
from ai.ingest import extract_pages

ROOT = Path(__file__).resolve().parents[2]


def test_evaluation_scoring():
    missing = {"kind": "missing"}
    result = {"mode": "escalate", "sources": []}
    assert correct(missing, result, "model-escalate")
    assert not correct(missing, result, "HTTP 429")
    case = load_cases()[0]
    source = {"page": 1, "file": "policy.pdf", "excerpt": case["expected"]}
    reply = {"mode": "answer", "text": case["expected"], "sources": [source]}
    assert correct(case, reply, "live")
    assert not correct(case, dict(reply, mode="excerpt"), "live")
    assert not correct(case, dict(reply, text="Unsupported"), "live")
    source["page"] = 2
    assert not correct(case, reply, "live")


def test_initial_record_matches_policies():
    rows = (ROOT / "docs/day4-initial.jsonl").read_text(encoding="utf8").splitlines()
    records = [json.loads(row) for row in rows]
    for case, record in zip(load_cases(), records, strict=True):
        assert case.items() <= record.items()
        assert record["passed"] == correct(case, record, record["status"])
        assert record["ms"] > 0
        if case["kind"] == "answer":
            pdf = ROOT / "data/samples" / case["workspace"] / "policy.pdf"
            pages = dict(extract_pages(pdf.read_bytes()))
            assert case["expected"] in pages[int(case["page"])]
            assert record["retrieval"][0][:2] == ["policy.pdf", int(case["page"])]
        elif case["kind"] == "conflict":
            assert {r[0] for r in record["retrieval"] if r[2] >= 0.40} == {
                "supplement.txt", "policy.pdf"}
    assert sum(r["passed"] for r in records) == 10
    assert round(median(r["ms"] for r in records)) == 833
