"""Explicit opt-in only. Send the ten frozen fictional questions through local FastAPI."""
import csv
import os
from pathlib import Path
from uuid import uuid4

from dotenv import dotenv_values
from fastapi.testclient import TestClient
import pymupdf

from backend.app.config import settings
from backend.app.main import app
from local_isolation import local_accounts


def test_live_policies(monkeypatch):
    assert os.environ.get("SUPPORTPILOT_LIVE") == "fictional"
    models = dotenv_values(".env")
    # The real .env takes precedence over process settings. Keep its credentials
    # and model IDs but let this opt-in test select the approved pair per case.
    models.pop("AI_APPROVED_MODEL", None)
    monkeypatch.setattr("ai.generate.dotenv_values", lambda path: models)
    with TestClient(app) as api, local_accounts(api) as accounts:
        _, _, _, n, s, owner, second, *_ = accounts
        stores = {"north": (n, owner), "south": (s, second)}
        sessions = {}

        def publish(name, pdf):
            route, headers = stores[name]
            uploaded = api.post(route + "/documents", headers=headers,
                                files={"file": (uuid4().hex + ".pdf", pdf, "application/pdf")})
            uploaded.raise_for_status()
            config = sessions[name]
            config["documents"].append(uploaded.json()["id"])
            api.put(route + "/assistant", headers=headers, json={
                "documents": config["documents"], "slug": config["slug"],
                "origins": [settings.frontend_origin], "published": True,
            }).raise_for_status()
            response = api.post("/help/" + config["slug"] + "/sessions")
            response.raise_for_status()
            config["token"] = response.json()["token"]

        for name in stores:
            sessions[name] = {"documents": [], "slug": name + "-" + uuid4().hex}
            publish(name, Path("data/samples", name, "policy.pdf").read_bytes())
        failures = []
        with open("ai/evaluation/questions.csv", encoding="utf-8-sig") as file:
            cases = list(csv.DictReader(file))
        assert len(cases) == 10
        for case in cases:
            name, provider = case["workspace"], case["provider"]
            monkeypatch.setenv("AI_PROVIDER", provider)
            monkeypatch.setenv("AI_APPROVED_MODEL", provider + "/" + models[provider.upper() + "_MODEL"])
            if case["additional_policy"]:
                with pymupdf.open() as pdf:
                    pdf.new_page().insert_text((50, 50), case["additional_policy"])
                    publish(name, pdf.tobytes())
            config = sessions[name]
            response = api.post("/help/" + config["slug"] + "/chat", json={
                "token": config["token"], "question": case["question"], "request_id": str(uuid4())})
            response.raise_for_status()
            result = response.json()
            print(case["id"], provider, result["mode"], result["sources"], flush=True)
            if case["expected"]:
                if result["mode"] != "answer":
                    failures.append((case["id"], result["mode"]))
                expected = [{"page": int(case["page"]), "excerpt": case["expected"]}]
                if result["sources"] != expected or case["expected"] not in result["text"]:
                    failures.append(case["id"])
            elif result["mode"] != "escalate" or result["sources"]:
                failures.append(case["id"])
        for path, auth in stores.values():
            info = api.get(path + "/ai-usage", headers=auth).json()
            print("Usage", info, flush=True)
            assert info["requests"] == info["monthly_questions"] == 5 and info["pending"] == 0
            assert info["provider_errors"] == 0
        assert not failures, failures
