"""Run explicitly with pytest against local Supabase after migration 010."""
from contextlib import ExitStack
from pathlib import Path
from secrets import token_urlsafe
from unittest.mock import patch
from uuid import uuid4

import httpx
from fastapi.testclient import TestClient

from ai.embeddings import embed
from backend.app.config import settings
from backend.app.main import app


def test_local_isolation():
    url = str(settings.supabase_url).rstrip("/")
    assert url in {"http://localhost:54321", "http://127.0.0.1:54321"}
    assert settings.supabase_service_role_key
    key = settings.supabase_service_role_key.get_secret_value()
    public = {"apikey": settings.supabase_publishable_key.get_secret_value()}
    admin = {"apikey": key, "Authorization": "Bearer " + key}
    embed(["When will my order ship?"])

    with TestClient(app) as api, httpx.Client(base_url=url, timeout=20) as db, ExitStack() as cleanup:
        def remove(path):
            db.delete(path, headers=admin).raise_for_status()

        def account():
            login = {"email": f"be04-{uuid4().hex}@example.com", "password": token_urlsafe(24)}
            created = db.post("/auth/v1/admin/users", headers=admin,
                              json={**login, "email_confirm": True})
            created.raise_for_status()
            uid = created.json()["id"]
            cleanup.callback(remove, "/auth/v1/admin/users/" + uid)
            session = db.post("/auth/v1/token?grant_type=password", headers=public, json=login)
            session.raise_for_status()
            return uid, {"Authorization": "Bearer " + session.json()["access_token"]}

        _, north_owner = account()
        _, south_owner = account()
        first_id, first = account()
        other_id, other = account()
        south_id, south = account()

        def workspace(name, owner, customers):
            result = api.post("/workspaces", headers=owner, json={"name": name})
            result.raise_for_status()
            wid = result.json()["id"]
            cleanup.callback(remove, "/rest/v1/workspaces?id=eq." + wid)
            db.post("/rest/v1/memberships", headers=admin, json=[
                {"user_id": uid, "workspace_id": wid, "role": "customer"} for uid in customers
            ]).raise_for_status()
            return "/workspaces/" + wid

        n = workspace("North BE04", north_owner, [first_id, other_id])
        s = workspace("South BE04", south_owner, [south_id])
        for route in ("/documents", "/chat", "/tickets"):
            assert api.get(n + route).status_code == 401
            assert api.get(s + route, headers=north_owner).status_code == 403

        def ask(path, customer, question):
            # Exercise retrieval and the excerpt fallback without any provider calls.
            with patch("ai.generate.dotenv_values", return_value={"AI_PROVIDER": "disabled"}):
                return api.post(path + "/chat", headers=customer, json={"question": question})

        question = "When will my order ship?"
        for store, path, owner, customer, days in [
            ("north", n, north_owner, first, 3), ("south", s, south_owner, south, 5)
        ]:
            pdf = Path("data/samples", store, "policy.pdf").read_bytes()
            files = {"file": (store + ".pdf", pdf, "application/pdf")}
            assert api.post(path + "/documents", headers=customer, files=files).status_code == 403
            assert api.post(path + "/documents", headers=owner, files=files).status_code == 201
            response = ask(path, customer, question)
            response.raise_for_status()
            answer = response.json()
            assert answer["mode"] == "excerpt"
            source, = answer["sources"]
            assert source["file"] == store + ".pdf" and source["page"] == 2
            assert f"{days} business days" in source["excerpt"]
        assert ask(s, first, question).status_code == 403
        assert ask(n, south, question).status_code == 403
        for path, owner, filename in [(n, north_owner, "north.pdf"), (s, south_owner, "south.pdf")]:
            listed = api.get(path + "/documents", headers=owner)
            listed.raise_for_status()
            document, = listed.json()
            assert document["filename"] == filename
            other_owner = south_owner if owner == north_owner else north_owner
            direct = db.get("/rest/v1/documents", headers={**public, **other_owner},
                            params={"id": "eq." + document["id"]})
            direct.raise_for_status()
            assert direct.json() == []

        message = ask(n, first, "Do you offer gift wrapping?").json()
        assert message["mode"] == "escalate"
        body = {"message_id": message["message_id"]}
        assert api.get(n + "/chat", headers=other).json() == []
        assert api.get(n + "/chat", headers=north_owner).status_code == 403
        assert api.get(n + "/chat", headers=first).json()[-1] == message
        tickets = n + "/tickets"
        assert api.post(tickets, headers=other, json=body).status_code == 404
        assert api.post(s + "/tickets", headers=south, json=body).status_code == 404
        opened = api.post(tickets, headers=first, json=body).json()
        assert opened["status"] == "Open"
        assert api.post(tickets, headers=first, json=body).json() == opened
        assert api.get(tickets, headers=other).json() == []
        assert api.get(tickets, headers=north_owner).json() == [opened]
        route = tickets + "/" + opened["id"]
        reply = {"reply": "Please ask the store for a quote."}
        for actor in (first, other, south_owner):
            assert api.patch(route, headers=actor, json=reply).status_code == 403
        assert api.patch(s + "/tickets/" + opened["id"], headers=south_owner,
                         json=reply).status_code == 404
        resolved = api.patch(route, headers=north_owner, json=reply).json()
        assert resolved["status"] == "Resolved" and resolved["reply"] == reply["reply"]
        assert api.get(tickets, headers=first).json() == [resolved]

        # Bypass FastAPI to verify Supabase grants and row policies independently.
        for table in ("messages", "tickets", "documents", "chunks"):
            assert db.get("/rest/v1/" + table, headers=public).status_code in (401, 403)
        for actor, table in [(other, "messages"), (north_owner, "messages"),
                             (other, "tickets"), (south_owner, "tickets"), (first, "documents")]:
            rows = db.get("/rest/v1/" + table, headers={**public, **actor})
            rows.raise_for_status()
            assert rows.json() == []
        headers = {**public, **first}
        assert db.get("/rest/v1/chunks", headers=headers).status_code == 403
        assert db.patch("/rest/v1/memberships", headers=headers, params={"user_id": "eq." + first_id},
                        json={"role": "owner"}).status_code == 403
        assert db.post("/rest/v1/rpc/search_workspace_chunks", headers=headers, json={
            "p_user_id": south_id, "p_workspace_id": s.split("/")[-1], "p_query": [1] * 384,
        }).status_code == 403
