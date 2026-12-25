"""Explicit local two-business release test with published draft PDFs."""
import os
import re
from pathlib import Path
from uuid import UUID, uuid4

import httpx
import pytest
from fastapi.testclient import TestClient

from backend.app.check_website import check_publication, read_documents
from backend.app.config import settings
from backend.app.mail import drain
from backend.app.main import app
from local_isolation import local_accounts


def test_website(monkeypatch):
    assert os.getenv("SUPPORTPILOT_LIVE") == "fictional"
    assert settings.mail_mode == "mailpit"
    docs = read_documents(Path(os.getenv("PILOT_PDF_DIR", "frontend/public/pilot")))
    with TestClient(app) as api, local_accounts(api) as accounts:
        db, _, admin, north, south, owner, other, *_ = accounts
        uid = api.get("/me", headers=owner).json()["user_id"]
        monkeypatch.setattr(settings, "supportpilot_owner_id", UUID(uid))
        monkeypatch.setattr(settings, "supportpilot_workspace_id", UUID(north.split("/")[-1]))
        tickets = []
        for store, headers, slug, files, question, expected in [
            (north, owner, "supportpilot", docs, "How many questions can I ask on Free?",
             "100 questions per workspace per month"),
            (south, other, "shop-" + uuid4().hex, {"south": Path("data/samples/south/policy.pdf").read_bytes()},
             "When will my order ship?", "5 business days"),
        ]:
            ids = []
            for name, raw in files.items():
                upload = api.post(store + "/documents", headers=headers,
                                  files={"file": (name + ".pdf", raw, "application/pdf")})
                upload.raise_for_status()
                ids.append(upload.json()["id"])
            config = dict(slug=slug, published=True, origins=[settings.frontend_origin], documents=ids)
            api.put(store + "/assistant", headers=headers, json=config).raise_for_status()
            if store == north:
                check_publication(docs)
                with pytest.raises(ValueError, match="versions"):
                    check_publication(dict(docs, rules=docs["rules"] + b" "))
            path = "/help/" + slug
            session = api.post(path + "/sessions").json()
            assert session["official"] == (store == north) and session["escalation"]
            token = session["token"]

            def ask(text):
                res = api.post(path + "/chat", json={"token": token, "question": text})
                res.raise_for_status()
                return res.json()

            answer = ask(question)
            assert answer["mode"] == "answer" and expected in answer["text"]
            assert answer["sources"][0]["page"] == (1 if store == north else 2)
            assert expected in answer["sources"][0]["excerpt"]
            unknown = ask("Where is my order #12345?")
            assert unknown["mode"] == "escalate" and not unknown["sources"]
            email = uuid4().hex + "@example.com"
            body = dict(token=token, message_id=unknown["message_id"], email=email)
            tid = api.post(path + "/tickets", json=body).json()["reference"]
            assert api.post(path + "/tickets", json=body).json()["reference"] == tid
            ticket = store + "/tickets/" + tid
            assert api.get(ticket, headers=other if store == north else owner).status_code == 403
            reply = "We received your request " + uuid4().hex
            api.patch(ticket, headers=headers, json={"reply": reply}).raise_for_status()
            actor = api.get("/me", headers=headers).json()["user_id"]
            staff = db.get("/auth/v1/admin/users/" + actor, headers=admin).json()["email"]
            tickets.append((email, tid, reply, staff))
            api.put(store + "/assistant", headers=headers, json=dict(config, published=False)).raise_for_status()
            assert api.post(path + "/sessions").status_code == 403
            if store == north:
                with pytest.raises(ValueError, match="publication"):
                    check_publication(docs)

        assert drain() >= 6
        inbox = f"http://127.0.0.1:{settings.mailpit_port}/api/v1"
        messages = httpx.get(inbox + "/messages").json()["messages"]

        def notice(address, kind):
            item = next(m for m in messages if m["To"][0]["Address"] == address and kind in m["Subject"])
            return httpx.get(inbox + "/message/" + item["ID"]).json()["Text"]

        for email, tid, reply, staff in tickets:
            assert "#track=" not in notice(staff, "opened")
            link = re.search(r"#track=([a-f0-9.-]+)", notice(email, "resolved"))[1]
            tracked = api.post("/track", json={"token": link}).json()
            assert tracked["reference"] == tid and tracked["status"] == "Resolved"
            assert tracked["events"][-1]["text"] == reply
