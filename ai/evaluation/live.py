"""Opt-in live smoke test. One generation call per provider, fictional data only."""
from functools import partial
from pathlib import Path

from ai.generate import generate
from ai.index import index_pdf
from ai.pipeline import answer
from ai.retrieve import LocalSearch


def main():
    root = Path(__file__).resolve().parents[2] / "data" / "samples"
    rows = []
    for store in ("north", "south"):
        pdf = (root / store / "policy.pdf").read_bytes()
        rows.extend(index_pdf(pdf, workspace_id=store, document_id=store, file="policy.pdf"))
    passed = True
    for provider, store, days in [("gemini", "north", 14), ("groq", "south", 30)]:
        result = answer("How long can I return a purchase?", workspace_id=store,
                        store=LocalSearch(rows, frozenset({store})),
                        complete=partial(generate, provider=provider))
        print(provider, store, result, flush=True)
        passed &= (result["mode"] == "answer" and f"{days} days" in result["text"]
                   and result["sources"][0]["page"] == 1)
    if not passed:
        raise SystemExit("At least one live answer was not verified.")


if __name__ == "__main__":
    main()
