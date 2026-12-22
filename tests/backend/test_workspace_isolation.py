from unittest.mock import patch
from uuid import uuid4

import numpy as np
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from backend.app import workspace_access as access
from backend.app.auth import Session, require_session
from backend.app.main import app


@pytest.mark.parametrize("method", ["GET", "POST"])
@pytest.mark.parametrize("role", [None, "customer", "outsider"])
def test_document_access_denied(method, role):
    session = Session(user_id=uuid4(), access_token="test-token")
    workspace = uuid4()
    if role:
        app.dependency_overrides[require_session] = lambda: session
    try:
        with patch.object(access, "workspace_request") as lookup, TestClient(app) as client:
            lookup.return_value.json.return_value = (
                [{"role": "customer"}] if role == "customer" else []
            )
            url = f"/workspaces/{workspace}/documents"
            if method == "POST":
                response = client.post(url, files={"file": ("policy.pdf", b"test")})
            else:
                response = client.get(url)
            assert response.status_code == (403 if role else 401)
            if role:
                filters = lookup.call_args.kwargs["params"]
                assert filters["workspace_id"] == f"eq.{workspace}"
                assert filters["user_id"] == f"eq.{session.user_id}"
    finally:
        app.dependency_overrides.pop(require_session, None)


def test_other_store_search_stops_before_embedding():
    session = Session(user_id=uuid4(), access_token="test-token")
    with (
        patch.object(access, "workspace_request") as lookup,
        patch("ai.retrieve.embed") as embed,
        patch.object(access, "backend_rpc") as search,
    ):
        lookup.return_value.json.return_value = []
        with pytest.raises(HTTPException) as error:
            access.search_workspace_chunks(session, uuid4(), "When will my order ship?")
        assert error.value.status_code == 403
        embed.assert_not_called()
        search.assert_not_called()


@pytest.mark.parametrize("role", ["owner", "customer"])
def test_search_uses_verified_user_and_workspace(role):
    session = Session(user_id=uuid4(), access_token="test-token")
    workspace = uuid4()
    with (
        patch.object(access, "workspace_request") as lookup,
        patch("ai.retrieve.embed") as embed,
        patch.object(access, "backend_rpc") as search,
    ):
        lookup.return_value.json.return_value = [{"role": role}]
        embed.return_value = np.ones((1, 384))
        search.return_value = []
        access.search_workspace_chunks(session, workspace, "When will my order ship?")
        search.assert_called_once_with(
            "search_workspace_chunks",
            {
                "p_user_id": str(session.user_id),
                "p_workspace_id": str(workspace),
                "p_query": [1.0] * 384,
            },
        )
