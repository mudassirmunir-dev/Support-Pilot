import json
from unittest.mock import Mock

import httpx
import pytest

from ai.index import Passage
from ai.pipeline import answer
from ai.retrieve import Match


class Published:
    exhaustive = True

    def review_passages(self, workspace, question):
        return [Match(Passage(workspace, "doc", "guide.pdf", 3, "We ship to\nPakistan."), .12)], self.exhaustive


@pytest.mark.parametrize("raw,expected", [
    ('{"decision":"missing"}', "missing"),
    ('{"decision":"clarify"}', "clarify"),
    ('{"decision":"answer","index":0,"quote":"We ship to Mars."}', "unavailable"),
    ("bad JSON", "unavailable"),
])
def test_only_confirmed_absence_qualifies(raw, expected):
    stats = {}
    answer("Where?", workspace_id="store", store=Published(), complete=lambda _: raw, metrics=stats)
    assert stats["decision"] == expected


def test_partial_coverage_never_confirms_absence():
    store = Published()
    store.exhaustive = False
    stats = {}
    answer("Where?", workspace_id="store", store=store,
           complete=lambda _: '{"decision":"missing"}', metrics=stats)
    assert stats["decision"] == "clarify"


@pytest.mark.parametrize("recover", [True, False])
def test_provider_retry(monkeypatch, recover):
    from ai import public_review
    monkeypatch.setattr(public_review.time, "sleep", lambda _: None)
    error = httpx.ReadTimeout("timeout")
    reply = json.dumps(dict(decision="answer", index=0, quote="We ship to Pakistan."))
    provider = Mock(side_effect=[error, reply if recover else error])
    stats = {}
    result = answer("Where?", workspace_id="store", store=Published(), complete=provider, metrics=stats)
    assert stats["provider_calls"] == 2
    assert stats["decision"] == ("answer" if recover else "unavailable")
    if recover:
        assert result["sources"][0]["excerpt"] == "We ship to\nPakistan."


def test_backup_recovers_missed_answer(monkeypatch):
    from ai import public_review
    for name, value in dict(AI_PROVIDER="gemini", GROQ_MODEL="test", GROQ_API_KEY="fake",
                            AI_BACKUP_MODEL="groq/test").items():
        monkeypatch.setenv(name, value)
    backup = Mock(return_value='{"decision":"answer","index":0,"quote":"We ship to Pakistan."}')
    monkeypatch.setattr(public_review, "generate", backup)
    for first in ['{"decision":"missing"}', httpx.ReadTimeout("timeout"), "bad JSON"]:
        stats = {}
        result = answer("Where?", workspace_id="north", store=Published(),
                        complete=Mock(side_effect=[first]), metrics=stats)
        assert result["mode"] == "answer" and stats["provider_calls"] == 2
