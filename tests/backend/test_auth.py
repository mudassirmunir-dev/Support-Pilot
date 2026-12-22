from unittest.mock import patch
from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient

from backend.app.main import app

client = TestClient(app)


@pytest.mark.parametrize("header", ["", "Basic example", "Bearer bad token"])
def test_missing_or_malformed_credentials(header):
    with patch("backend.app.auth.httpx.get") as lookup:
        response = client.get("/me", headers={"Authorization": header})
        lookup.assert_not_called()
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_identity_comes_from_supabase():
    user_id = str(uuid4())
    with patch("backend.app.auth.httpx.get") as lookup:
        lookup.return_value = httpx.Response(
            200, json={"id": user_id}, request=httpx.Request("GET", "https://example.test")
        )
        response = client.get(
            "/me?user_id=someone-else", headers={"Authorization": "Bearer test-token"}
        )
        assert lookup.call_args.kwargs["headers"]["Authorization"] == "Bearer test-token"
    assert response.status_code == 200
    assert response.json() == {"user_id": user_id}


@pytest.mark.parametrize("status, expected", [(401, 401), (403, 401), (500, 503)])
def test_failed_verification(status, expected):
    with patch("backend.app.auth.httpx.get") as lookup:
        lookup.return_value = httpx.Response(
            status, request=httpx.Request("GET", "https://example.test")
        )
        response = client.get("/me", headers={"Authorization": "Bearer test-token"})
    assert response.status_code == expected
    assert "test-token" not in response.text
