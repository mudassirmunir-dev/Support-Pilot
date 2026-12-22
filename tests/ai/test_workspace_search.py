from pathlib import Path

import pytest

from ai.index import index_pdf
from ai.retrieve import LocalSearch, retrieve


@pytest.fixture(scope="module")
def rows():
    samples = Path(__file__).resolve().parents[2] / "data" / "samples"
    return [
        row
        for store in ("north", "south")
        for row in index_pdf((samples / store / "policy.pdf").read_bytes(),
                             workspace_id=store, document_id=store + "-1", file="policy.pdf")
    ]


@pytest.mark.parametrize("store,days,dispatch", [("north", 14, 3), ("south", 30, 5)])
def test_same_questions_distinct_evidence(rows, store, days, dispatch):
    assert len(rows) == 4 and all(len(row.embedding) == 384 for row in rows)
    session = LocalSearch(rows, frozenset({store}))
    for question, page, expected in [
        ("How long can I return a purchase?", 1, f"within {days} days"),
        ("When will my order ship?", 2, f"within {dispatch} business days"),
    ]:
        results = retrieve(question, workspace_id=store, store=session)
        assert len(results) == 2
        assert all(m.passage.workspace_id == store for m in results)
        best = results[0].passage
        assert (best.file, best.page, best.document_id) == ("policy.pdf", page, store + "-1")
        assert expected in best.text
        print(store, page, expected, round(results[0].score, 3))


def test_membership_before_ranking(rows):
    session = LocalSearch(rows, frozenset({"north"}))
    with pytest.raises(PermissionError):
        retrieve("Returns?", workspace_id="south", store=session)
    # A stronger foreign match must not crowd out the authorized top result.
    south = rows[2]
    assert session.search("north", south.embedding, 1)[0].passage.workspace_id == "north"
