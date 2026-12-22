import pytest

from ai.index import Passage
from ai.retrieve import LocalSearch, Match, retrieve


def test_invalid_and_empty_search():
    empty = LocalSearch([], frozenset({"north"}))
    assert retrieve("Returns?", workspace_id="north", store=empty) == []
    for workspace, limit in [("", 1), ("north", 4), ("north", 0)]:
        with pytest.raises(ValueError):
            retrieve("Returns?", workspace_id=workspace, limit=limit, store=empty)


def test_reject_mixed_backend_response():
    class BrokenSearch:
        def search(self, workspace_id, vector, limit):
            return [Match(Passage(s, "id", "policy.pdf", 1, "text"), 0.8)
                    for s in ("north", "south")]

    with pytest.raises(PermissionError):
        retrieve("Returns?", workspace_id="north", store=BrokenSearch())
