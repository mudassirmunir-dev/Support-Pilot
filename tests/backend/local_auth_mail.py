"""Use the local Supabase Auth and Mailpit endpoints with a new fictional address."""

from pathlib import Path

import html
import re
import time
from secrets import token_urlsafe
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

import httpx
from fastapi.testclient import TestClient

from backend.app.main import app

from backend.app.config import settings


def test_confirmation_and_recovery():
    url = str(settings.supabase_url).rstrip("/")
    assert url in ("http://127.0.0.1:54321", "http://127.0.0.1:56321", "http://localhost:54321")
    key = settings.supabase_service_role_key.get_secret_value()
    admin = {"apikey": key, "Authorization": "Bearer " + key}
    public = {"apikey": settings.supabase_publishable_key.get_secret_value()}
    email = uuid4().hex + "@example.com"
    account = {"email": email, "password": token_urlsafe(30)}
    inbox = f"http://127.0.0.1:{settings.mailpit_port}/api/v1"
    with httpx.Client(base_url=url, timeout=15) as client:

        def verify(kind):
            for _ in range(15):
                for message in client.get(inbox + "/messages").json()["messages"]:
                    if message["To"][0]["Address"] != email:
                        continue
                    content = client.get(inbox + "/message/" + message["ID"]).json()
                    for href in re.findall('href="([^"]+)"', content["HTML"]):
                        link = urlsplit(html.unescape(href))
                        if parse_qs(link.query).get("type") != [kind]:
                            continue
                        assert link.path == "/auth/v1/verify"
                        # Only call the fixed local endpoint. Never log the action link.
                        res = client.get(link.path + "?" + link.query, headers=public)
                        assert res.is_redirect
                        redirect = urlsplit(res.headers["location"])
                        assert (
                            redirect.hostname in ("localhost", "127.0.0.1")
                            and redirect.port == 5173
                        )
                        return parse_qs(redirect.fragment)["access_token"][0]
                time.sleep(1)
            raise AssertionError("Expected local confirmation or recovery mail")

        assert not client.get("/auth/v1/settings", headers=public).json()[
            "mailer_autoconfirm"
        ]
        response = client.post(
            "/auth/v1/signup",
            headers=public,
            json={**account, "data": {"business_name": "Signup shop"}},
        )
        assert response.status_code == 200 and "access_token" not in response.json()
        uid = response.json()["id"]

        def stores():
            return client.get(
                "/rest/v1/workspaces", headers=admin, params={"created_by": "eq." + uid}
            ).json()

        try:
            assert not stores()
            confirmed = verify("signup")
            created = stores()
            assert len(created) == 1
            # Verify that the newly confirmed account can publish without an admin-created membership.
            with TestClient(app) as api:
                workspace = "/workspaces/" + created[0]["id"]
                headers = {"Authorization": "Bearer " + confirmed}
                pdf = Path("data/samples/north/policy.pdf").read_bytes()
                upload = api.post(workspace + "/documents", headers=headers,
                                  files={"file": ("policy.pdf", pdf, "application/pdf")})
                upload.raise_for_status()
                slug = "signup-" + uuid4().hex
                config = {
                    "slug": slug, "published": True, "documents": [upload.json()["id"]],
                    "origins": [settings.frontend_origin], "escalation": False,
                }
                api.put(workspace + "/assistant", headers=headers, json=config).raise_for_status()
                guest = api.post("/help/" + slug + "/sessions")
                guest.raise_for_status()
                assert guest.json()["name"] == "Signup shop"
            assert client.post(
                "/auth/v1/recover", headers=public, json={"email": email}
            ).is_success
            token = verify("recovery")
            account["password"] = token_urlsafe(32)
            assert client.put(
                "/auth/v1/user",
                headers={**public, "Authorization": "Bearer " + token},
                json={"password": account["password"]},
            ).is_success
            assert client.post(
                "/auth/v1/token?grant_type=password", headers=public, json=account
            ).is_success
            assert len(stores()) == 1
        finally:
            client.delete(
                "/rest/v1/workspaces", headers=admin, params={"created_by": "eq." + uid}
            ).raise_for_status()
            client.delete(
                "/auth/v1/admin/users/" + uid, headers=admin
            ).raise_for_status()
