from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

import numpy as np
import pymupdf
import pytest
from fastapi.testclient import TestClient

from backend.app.auth import Session, require_session
from backend.app.main import app
from backend.app.routes import documents


@pytest.fixture
def owner():
    session = Session(user_id=uuid4(), access_token="test-token")
    app.dependency_overrides[require_session] = lambda: session
    try:
        with patch("backend.app.workspace_access.workspace_request") as lookup:
            lookup.return_value.json.return_value = [{"role": "owner"}]
            with TestClient(app) as client:
                yield client, session
    finally:
        app.dependency_overrides.pop(require_session, None)


def upload(client, workspace, content):
    return client.post(
        f"/workspaces/{workspace}/documents",
        files={"file": ("policy.pdf", content, "application/pdf")},
    )


@pytest.mark.parametrize("store", ["north", "south"])
def test_owner_indexes_both_pages(owner, store):
    client, session = owner
    workspace = uuid4()
    pdf = Path("data/samples", store, "policy.pdf").read_bytes()
    saved = {"id": str(uuid4()), "filename": "policy.pdf", "status": "indexed"}
    with (
        patch("ai.index.chunk_page", side_effect=lambda text: [text]),
        patch("ai.index.embed") as embed,
        patch.object(documents, "backend_rpc") as save,
    ):
        embed.return_value = np.ones((2, 384)) / np.sqrt(384)
        save.return_value = saved
        response = upload(client, workspace, pdf)

    assert response.status_code == 201
    assert response.json() == saved
    save.assert_called_once()
    function, payload = save.call_args.args
    assert function == "publish_policy"
    assert payload["p_user_id"] == str(session.user_id)
    assert payload["p_workspace_id"] == str(workspace)
    chunks = payload["p_chunks"]
    assert [chunk["page_number"] for chunk in chunks] == [1, 2]
    assert all(chunk["content"] and len(chunk["embedding"]) == 384 for chunk in chunks)


@pytest.mark.parametrize("case", ["empty", "corrupt", "oversized", "no_text"])
def test_invalid_upload_never_saves(owner, case):
    client, _ = owner
    if case == "empty":
        content = b""
    elif case == "corrupt":
        content = b"broken pdf"
    elif case == "oversized":
        content = b"x" * (5 * 1024 * 1024 + 1)
    else:
        with pymupdf.open() as pdf:
            pdf.new_page()
            content = pdf.tobytes()

    with patch.object(documents, "backend_rpc") as save:
        response = upload(client, uuid4(), content)
        assert response.status_code == (413 if case == "oversized" else 422)
        save.assert_not_called()


def test_owner_lists_only_requested_workspace(owner):
    client, _ = owner
    workspace = uuid4()
    with patch.object(documents, "workspace_request") as query:
        query.return_value.json.return_value = []
        response = client.get(f"/workspaces/{workspace}/documents")
        assert response.status_code == 200
        assert response.json() == []
        assert query.call_args.kwargs["params"]["workspace_id"] == f"eq.{workspace}"
