import httpx
import pytest

from ai.check_provider import probe


@pytest.mark.parametrize("provider", ["gemini", "groq"])
@pytest.mark.parametrize("status", [200, 429])
def test_probe(monkeypatch, provider, status):
    monkeypatch.setattr("ai.generate.dotenv_values", lambda path: {})
    monkeypatch.setenv(provider.upper() + "_API_KEY", "test-only")
    monkeypatch.setenv(provider.upper() + "_MODEL", "demo")
    calls = []

    def respond(request):
        calls.append(request.url.host)
        assert b"test-only" not in request.content
        assert "test-only" not in str(request.url)
        if provider == "gemini":
            assert request.headers["x-goog-api-key"] == "test-only"
            result = {"candidates": [{"content": {"parts": [{"text": "14"}]}}]}
        else:
            assert request.headers["Authorization"] == "Bearer test-only"
            result = {"choices": [{"message": {"content": "14"}}]}
        return httpx.Response(status, json=result)

    with httpx.Client(transport=httpx.MockTransport(respond)) as client:
        if status == 429:
            with pytest.raises(httpx.HTTPStatusError):
                probe(provider, client)
        else:
            assert probe(provider, client)
    assert len(calls) == 1
