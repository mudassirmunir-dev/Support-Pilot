import json
from functools import partial
from unittest.mock import Mock

import numpy as np
import httpx
import pytest

from ai.generate import generate
from ai.index import Passage
from ai.pipeline import answer
from ai.retrieve import Match

QUESTION = "How long can I return a purchase?"
LINE = "Return unused items within 14 days of delivery."


def hit(text=LINE, score=0.8):
    return Match(Passage("north", "doc", "policy.pdf", 1, text), score)


@pytest.fixture(autouse=True)
def local(monkeypatch):
    monkeypatch.setattr("ai.retrieve.embed", lambda texts: np.zeros((1, 384)))
    monkeypatch.setattr("ai.generate.dotenv_values", lambda path: {})


def ask(matches, complete):
    store = Mock()
    store.search.return_value = matches
    return answer(QUESTION, workspace_id="north", store=store, complete=complete)


@pytest.mark.parametrize("matches", [[], [hit(score=0.1)], [hit(), hit(LINE.replace("14", "30"))]])
def test_insufficient_or_conflicting(matches):
    model = Mock()
    assert ask(matches, model)["mode"] == "escalate"
    model.assert_not_called()


@pytest.mark.parametrize("raw", ["not json", "null", '{"escalate":true}',
                                 '{"source":1,"answer":"Returns within 90 days."}',
                                 json.dumps({"source": 2, "answer": LINE})])
def test_unsupported(raw):
    assert ask([hit()], lambda prompt: raw)["sources"] == []


@pytest.mark.parametrize("provider", ["gemini", "groq"])
@pytest.mark.parametrize("status", [200, 429, 503, "timeout"])
def test_generation(monkeypatch, provider, status):
    monkeypatch.setenv(provider.upper() + "_API_KEY", "fake")
    monkeypatch.setenv(provider.upper() + "_MODEL", "test")
    calls = []

    def respond(request):
        calls.append(request.url.host)
        assert LINE.encode() in request.content
        if status == "timeout":
            raise httpx.ReadTimeout("test")
        raw = json.dumps({"source": 1, "answer": LINE})
        data = ({"choices": [{"message": {"content": raw}}]} if provider == "groq"
                else {"candidates": [{"content": {"parts": [{"text": raw}]}}]})
        return httpx.Response(status, json=data)

    with httpx.Client(transport=httpx.MockTransport(respond)) as client:
        result = ask([hit()], partial(generate, provider=provider, client=client))
    assert len(calls) == 1
    assert result["mode"] == ("answer" if status == 200 else "excerpt")
    assert result["sources"] == [{"file": "policy.pdf", "page": 1, "excerpt": LINE}]
