"""Explicit local-only acceptance test. Mailpit and migrated Supabase must be running."""

import json
import os
import re
import subprocess
from threading import Thread
from time import sleep
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from pathlib import Path
from secrets import token_urlsafe
from uuid import UUID, uuid4

import httpx
from fastapi.testclient import TestClient
from pydantic import SecretStr

from backend.app.config import settings
from backend.app.mail import drain
from backend.app.main import app


def fictional_review(prompt, **_):
    """Stub only the provider boundary; the actual reviewer validates its quote."""
    from ai.public_review import PROMPT

    assert prompt.startswith(PROMPT)
    payload = json.loads(prompt[len(PROMPT):])
    assert payload["question"] == "When will my order ship?"
    expected = (
        "We ship orders within 3 business days of payment.",
        "We ship orders within 5 business days of payment.",
    )
    choices = [(item["index"], quote) for item in payload["passages"]
               for quote in expected if quote in " ".join(item["text"].split())]
    assert choices, "No dispatch policy was retrieved from the published fixture"
    assert len({quote for _, quote in choices}) == 1, "Conflicting fixture policies"
    index, quote = choices[0]
    return json.dumps({"decision": "answer", "index": index, "quote": quote})


def test_release(monkeypatch):
    url = str(settings.supabase_url).rstrip("/")
    assert url in ("http://127.0.0.1:54321", "http://127.0.0.1:56321", "http://localhost:54321")
    monkeypatch.setattr(settings, "link_secret", SecretStr(token_urlsafe(48)))
    monkeypatch.setattr(settings, "mail_mode", "mailpit")
    monkeypatch.setattr(settings, "guest_origins", "http://127.0.0.1:5198")
    offline = os.getenv("SUPPORTPILOT_LIVE") != "fictional"
    if offline:
        monkeypatch.setenv("AI_PROVIDER", "disabled")
        monkeypatch.delenv("AI_BACKUP_MODEL", raising=False)
        monkeypatch.setattr("backend.app.ai_service.generate", fictional_review)
    key = settings.supabase_service_role_key.get_secret_value()
    service = {"apikey": key, "Authorization": "Bearer " + key}
    with (
        TestClient(app) as api,
        httpx.Client(base_url=url, timeout=20) as db,
        ExitStack() as cleanup,
    ):

        def account(name, credentials=None):
            login = {
                "email": uuid4().hex + "@example.com",
                "password": token_urlsafe(32),
            }
            if credentials is not None:
                credentials.update(login)
            created = db.post(
                "/auth/v1/admin/users",
                headers=service,
                json={
                    **login,
                    "email_confirm": True,
                    "user_metadata": {"business_name": name},
                },
            )
            created.raise_for_status()
            uid = created.json()["id"]
            cleanup.callback(db.delete, "/auth/v1/admin/users/" + uid, headers=service)
            token = db.post(
                "/auth/v1/token?grant_type=password",
                headers={
                    "apikey": settings.supabase_publishable_key.get_secret_value()
                },
                json=login,
            )
            token.raise_for_status()
            headers = {"Authorization": "Bearer " + token.json()["access_token"]}
            ws = api.get("/workspaces", headers=headers).json()
            if name:
                assert ws[0]["name"] == name and ws[0]["role"] == "owner"
                cleanup.callback(
                    db.delete,
                    "/rest/v1/workspaces?id=eq." + ws[0]["id"],
                    headers=service,
                )
            return (
                headers,
                uid,
                login["email"],
                "/workspaces/" + ws[0]["id"] if name else None,
            )

        owner, oid, _, north = account("North")
        other, _, _, south = account("South")
        customer, uid, email, _ = account("")
        assert api.get(north + "/dashboard", headers=other).status_code == 403
        assert api.get("/admin/users", headers=owner).status_code == 403
        assert api.get("/admin/usage", headers=owner).status_code == 403
        monkeypatch.setattr(settings, "platform_admins", oid)
        assert api.get("/admin/health", headers=owner).json()["database"] == "ok"

        def invite():
            res = api.post(north + "/invitations", headers=owner, json={"email": email})
            res.raise_for_status()
            return res.json()

        expired = invite()
        pending = api.get(north + "/members", headers=owner).json()[0]
        assert api.post(
            north + "/invitations/" + pending["id"] + "/revoke", headers=owner
        ).is_success
        accept = "/invitations/accept"
        assert api.post(accept, headers=customer, json=expired).status_code == 403
        token = invite()
        assert drain() >= 1
        inbox = f"http://127.0.0.1:{settings.mailpit_port}/api/v1"
        invitation = next(
            m
            for m in httpx.get(inbox + "/messages").json()["messages"]
            if m["To"][0]["Address"] == email and m["Subject"] == "Workspace invitation"
        )
        assert (
            token["token"]
            in httpx.get(inbox + "/message/" + invitation["ID"]).json()["Text"]
        )
        assert api.post(accept, headers=other, json=token).status_code == 403
        with ThreadPoolExecutor(2) as pool:
            assert sorted(
                pool.map(
                    lambda _: (
                        api.post(accept, headers=customer, json=token).status_code
                    ),
                    range(2),
                )
            ) == [200, 403]
        assert api.get(north + "/tickets", headers=customer).is_success
        assert api.get(north + "/members?limit=1", headers=owner).json()[0]["id"] == uid
        assert api.get(north + "/members?offset=1", headers=owner).json() == []
        assert api.get(north + "/members", headers=customer).status_code == 403
        member = north + "/members/" + uid
        for role in ("owner", "customer"):
            assert api.patch(member, headers=owner, json={"role": role}).is_success
        assert api.post(member + "/remove", headers=owner).is_success
        assert api.get(north + "/tickets", headers=customer).status_code == 403

        def upload(store, actor, fixture):
            file = Path("data/samples", fixture, "policy.pdf")
            res = api.post(
                store + "/documents",
                headers=actor,
                files={
                    "file": (fixture + ".pdf", file.read_bytes(), "application/pdf")
                },
            )
            res.raise_for_status()
            return res.json()["id"]

        doc = upload(north, owner, "north")
        upload(north, owner, "south")
        private = upload(south, other, "south")
        slug = "supportpilot"
        portal = "/help/" + slug
        config = {
            "slug": slug,
            "published": True,
            "documents": [private],
            "origins": [settings.frontend_origin],
        }
        assert (
            api.put(north + "/assistant", headers=owner, json=config).status_code == 403
        )
        config["documents"] = [doc]
        monkeypatch.setattr(settings, "supportpilot_owner_id", None)
        assert api.put(north + "/assistant", headers=owner, json=config).status_code == 403
        monkeypatch.setattr(settings, "supportpilot_owner_id", UUID(oid))
        monkeypatch.setattr(settings, "supportpilot_workspace_id", UUID(north.split("/")[-1]))
        rival = dict(config, documents=[private])
        assert api.put(south + "/assistant", headers=other, json=rival).status_code == 403
        rival["slug"] = "support-pilot"
        assert api.put(south + "/assistant", headers=other, json=rival).status_code == 403
        rival["slug"] = "south-" + uuid4().hex
        assert api.put(south + "/assistant", headers=other,
                       json=dict(rival, assistant_name="Support Pilot Team")).status_code == 403
        api.put(south + "/assistant", headers=other, json=rival).raise_for_status()
        second = "/help/" + rival["slug"]
        rival_token = api.post(second + "/sessions").json()["token"]
        plans = api.get("/plans").json()["plans"]
        assert plans == {"free": {"documents": 5, "monthly_requests": 100},
                         "pro": {"documents": 100, "monthly_requests": 5000}}
        assert api.get(north + "/analytics", headers=owner).json()["limits"] == plans["free"]
        first = api.get(north + "/documents?limit=1", headers=owner).json()
        following = api.get(north + "/documents?limit=1&offset=1", headers=owner).json()
        assert len(first) == len(following) == 1 and first != following
        assert api.get(north + "/documents?limit=0", headers=owner).status_code == 422
        assert api.get(north + "/conversations", headers=other).status_code == 403
        assert api.get(north + "/subscription", headers=other).status_code == 403
        assert api.get("/admin/users?offset=1000000", headers=owner).json() == []
        assert api.put(north + "/assistant", headers=owner,
                       json=dict(config, documents=[private])).status_code == 403
        api.put(north + "/assistant", headers=owner, json=config).raise_for_status()
        assert (
            api.post(
                portal + "/sessions", headers={"Origin": "https://denied.example"}
            ).status_code
            == 403
        )
        with monkeypatch.context() as disabled:
            disabled.setattr(settings, "supportpilot_workspace_id", None)
            assert api.post(portal + "/sessions").status_code == 403
        start = api.post(portal + "/sessions")
        start.raise_for_status()
        assert start.json()["official"] is True
        assert "official_owner" not in start.json() and "official_workspace" not in start.json()
        guest = {"token": start.json()["token"]}
        assert (
            api.post(
                second + "/chat", json={**guest, "question": "Shipping?"}
            ).status_code
            == 403
        )
        reply = api.post(
            portal + "/chat", json={**guest, "question": "When will my order ship?"}
        )
        reply.raise_for_status()
        assert reply.json()["mode"] == "answer" and reply.json()["sources"], reply.json()
        assert "3 business days" in reply.json()["sources"][0]["excerpt"]
        assert "version" not in reply.text and ".pdf" not in reply.text
        usage = api.get("/admin/usage", headers=owner)
        usage.raise_for_status()
        assert any(row["workspace_id"] == north.split("/")[-1] and row["questions"] == 1
                   for row in usage.json())
        assert api.get(north + "/ai-usage", headers=other).status_code == 403
        counts = api.get(north + "/ai-usage", headers=owner).json()
        assert counts["requests"] == counts["monthly_questions"] == counts["answers"] == 1
        body = {**guest, "message_id": reply.json()["message_id"], "email": email}
        assert (
            api.post(
                portal + "/tickets", json={**body, "token": token_urlsafe(32)}
            ).status_code
            == 403
        )
        assert api.post(second + "/tickets", json=dict(body, token=rival_token)).status_code == 403
        rival_reply = api.post(second + "/chat", json={"token": rival_token, "question": "When will my order ship?"})
        rival_reply.raise_for_status()
        assert rival_reply.json()["mode"] == "answer" and rival_reply.json()["sources"], rival_reply.json()
        assert "5 business days" in rival_reply.json()["sources"][0]["excerpt"]
        if offline:
            def unavailable(*args, **kwargs):
                raise ValueError("External generation disabled for offline test")

            with monkeypatch.context() as disabled:
                disabled.setattr("backend.app.ai_service.generate", unavailable)
                unavailable_reply = api.post(second + "/chat", json={"token": rival_token,
                    "question": "When will my order ship?"})
                unavailable_reply.raise_for_status()
                result = unavailable_reply.json()
                assert result["mode"] == "escalate" and result["sources"] == []
                assert "No ticket was opened" in result["text"]
                assert not result.get("ticket_reference")
                assert api.get(south + "/tickets", headers=other).json() == []
        opened = api.post(portal + "/tickets", json=body)
        opened.raise_for_status()
        tid = opened.json()["reference"]
        assert api.post(portal + "/tickets", json=body).json()["reference"] == tid
        path = north + "/tickets/" + tid
        assert api.get(south + "/tickets/" + tid, headers=other).status_code == 403
        assert (
            api.get(path, headers=owner).json()["transcript"][0]["text"]
            == reply.json()["text"]
        )
        assignment = {
            "action": "assigned",
            "assignee": oid,
            "text": "Assigned",
            "request_id": str(uuid4()),
        }
        api.post(path + "/events", headers=owner, json=assignment).raise_for_status()
        event = {"action": "reply", "text": "We can help", "request_id": str(uuid4())}
        for _ in range(2):
            api.post(path + "/events", headers=owner, json=event).raise_for_status()
        assert len(api.get(path, headers=owner).json()["events"]) == 2
        api.patch(path, headers=owner, json={"reply": "Done"}).raise_for_status()
        summary = api.get(north + "/ai-usage", headers=owner).json()
        assert summary["resolution_rate"] == 1 and summary["resolved"] == 1
        retry = dict(**guest, question="Where is my order #12345?", request_id=str(uuid4()))
        with ThreadPoolExecutor(2) as pool:
            responses = list(pool.map(lambda _: api.post(portal + "/chat", json=retry), range(2)))
        assert sorted(r.status_code for r in responses) == [200,409]
        counts = api.get(north + "/ai-usage", headers=owner).json()
        assert counts["monthly_questions"] == counts["requests"] == 2
        assert counts["escalations"] == 1 and counts["provider_calls"] == 1
        assert api.get(north + "/analytics", headers=owner).json()["resolved"] == 1
        contact = dict(**guest, question="Contact us", email=email, request_id=str(uuid4()))
        with ThreadPoolExecutor(2) as pool:
            refs = list(pool.map(lambda _: api.post(portal + "/contact", json=contact).json()["reference"], range(2)))
        assert refs[0] == refs[1]
        assert api.post(portal + "/contact", json=dict(contact, question="Changed")).status_code == 409
        assert api.get(north + "/tickets/" + refs[0], headers=owner).json()["status"] == "Open"
        assert api.get(south + "/tickets/" + refs[0], headers=other).status_code == 403
        assert len(api.get(north + "/tickets", headers=owner).json()) == 2
        assert api.get(north + "/tickets?offset=2", headers=owner).json() == []
        assert api.get(north + "/conversations?offset=3", headers=owner).json() == []
        for _ in range(9):
            assert api.post(portal + "/sessions").is_success
        assert api.post(portal + "/sessions").status_code == 429
        config["published"] = False
        api.put(north + "/assistant", headers=owner, json=config).raise_for_status()
        assert (
            api.post(portal + "/chat", json={**guest, "question": "Hello"}).status_code
            == 403
        )
        assert api.put(south + "/assistant", headers=other,
                       json=dict(rival, slug="supportpilot")).status_code == 403
        assert api.post(portal + "/sessions").status_code == 403
        assert drain() >= 5
        inbox = f"http://127.0.0.1:{settings.mailpit_port}/api/v1"
        messages = httpx.get(inbox + "/messages").json()["messages"]
        item = next(
            m
            for m in messages
            if m["To"][0]["Address"] == email and "resolved" in m["Subject"]
        )
        text = httpx.get(inbox + "/message/" + item["ID"]).json()["Text"]
        assert "We can help" not in text
        link = re.search(r"#track=([a-f0-9.-]+)", text)[1]
        assert api.post("/track", json={"token": link + "a"}).status_code == 403
        tracked = api.post("/track", json={"token": link}).json()
        assert tracked["reference"] == tid and tracked["status"] == "Resolved"
        assert drain() == 0

        # Use a new handle so the preceding session quota test remains independent.
        if os.getenv("SUPPORTPILOT_BROWSER_TEST") == "1":
            import uvicorn

            assert settings.frontend_origin in ("http://localhost:5173", "http://localhost:5174")
            # Allow a running preview on 5173/8197 during local release checks.
            api_port = 8198 if settings.frontend_origin.endswith(":5174") else 8197
            handle = "browser-" + uuid4().hex
            login = {}
            agent, _, _, store = account("Browser Store", login)
            guest_email = handle + "@example.com"
            server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=api_port))
            worker = Thread(target=server.run, daemon=True)
            worker.start()
            try:
                for _ in range(100):
                    if server.started:
                        break
                    sleep(0.1)
                assert server.started
                def run_browser(payload):
                    subprocess.run(
                        ["node", "tests/local-portal.mjs", handle],
                        cwd="frontend",
                        input=json.dumps({**payload, "apiPort": api_port, "origin": settings.frontend_origin}).encode(),
                        check=True,
                        timeout=240,
                        env={k: os.environ[k] for k in ("PILOT_RECORD", "PATH", "HOME", "USERPROFILE", "LOCALAPPDATA", "SystemRoot", "PROGRAMFILES", "PROGRAMFILES(X86)", "APPDATA", "TEMP", "TMP") if k in os.environ},
                    )

                run_browser({
                    "login": login, "email": guest_email, "url": url,
                    "key": settings.supabase_publishable_key.get_secret_value(),
                })
                tickets = api.get(store + "/tickets", headers=agent).json()
                assert len(tickets) == 1 and tickets[0]["status"] == "Resolved"
                assert drain() >= 1
                message = next(
                    m for m in httpx.get(inbox + "/messages").json()["messages"]
                    if m["To"][0]["Address"] == guest_email and "resolved" in m["Subject"]
                )
                text = httpx.get(inbox + "/message/" + message["ID"]).json()["Text"]
                tracking = re.search(r"#track=([a-f0-9.-]+)", text)[1]
                run_browser({"tracking": tracking, "reference": tickets[0]["id"]})
            finally:
                server.should_exit = True
                worker.join(timeout=10)
