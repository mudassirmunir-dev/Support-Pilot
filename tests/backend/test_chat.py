from unittest.mock import patch
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from backend.app.auth import Session, require_session
from backend.app.main import app
from backend.app.routes import chat, tickets


@pytest.fixture
def account():
    session = Session(user_id=uuid4(), access_token="test")
    app.dependency_overrides[require_session] = lambda: session
    try:
        with TestClient(app) as client:
            yield client, session, f"/workspaces/{uuid4()}"
    finally:
        app.dependency_overrides.pop(require_session, None)


@pytest.mark.parametrize("mode", ["answer", "excerpt", "escalate"])
def test_chat_saves_verified_identity(account, mode):
    client, session, path = account
    result = {"mode": mode, "text": "Example", "sources": []}
    with (
        patch.object(chat, "require_workspace_role", return_value="customer"),
        patch.object(chat, "answer_question", return_value=result),
        patch.object(chat, "backend_rpc") as save,
    ):
        save.return_value = {**result, "message_id": str(uuid4())}
        response = client.post(path + "/chat", json={"question": "Shipping?"})
        assert response.status_code == 200
        assert response.json()["mode"] == mode
        assert save.call_args.args[1]["actor"] == str(session.user_id)
        assert save.call_args.args[1]["data"]["result"] == result


def test_owner_cannot_read_customer_history(account):
    client, _, path = account
    with patch.object(chat, "require_workspace_role", return_value="owner"):
        assert client.get(path + "/chat").status_code == 403


def test_blank_question(account):
    client, _, path = account
    assert client.post(path + "/chat", json={"question": "  "}).status_code == 422


def test_unavailable_message(account):
    client, _, path = account
    with (
        patch.object(chat, "require_workspace_role", return_value="customer"),
        patch.object(tickets, "workspace_request") as rpc,
    ):
        rpc.return_value.json.return_value = {}
        response = client.post(path + "/tickets", json={"message_id": str(uuid4())})
        assert response.status_code == 404


def test_customer_cannot_reply(account):
    client, _, path = account
    with patch("backend.app.workspace_access.require_workspace_role", return_value="customer"):
        response = client.patch(path + "/tickets/" + str(uuid4()), json={"reply": "Done"})
        assert response.status_code == 403


def test_customer_ticket_filter(account):
    client, session, path = account
    with (
        patch.object(tickets, "require_workspace_role", return_value="customer"),
        patch.object(tickets, "workspace_request") as query,
    ):
        query.return_value.json.return_value = []
        assert client.get(path + "/tickets").json() == []
        assert query.call_args.kwargs["params"]["customer_id"] == f"eq.{session.user_id}"
