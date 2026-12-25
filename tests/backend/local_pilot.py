"""Opt-in live evaluation on the published local SupportPilot workspace."""
import csv
import json
import logging
import os
from pathlib import Path

from dotenv import dotenv_values
from fastapi.testclient import TestClient

from ai.ingest import extract_pages
from backend.app.config import settings
from backend.app.main import app


def test_pilot(monkeypatch, caplog):
    assert os.getenv("SUPPORTPILOT_LIVE") == "fictional"
    assert str(settings.supabase_url).rstrip("/") in {"http://127.0.0.1:56321", "http://127.0.0.1:54321"}
    models = dotenv_values(".env")
    sources = json.loads(Path("frontend/src/pilot-sources.json").read_text())
    for sentence, key in sources.items():
        pdf = Path(f"frontend/public/pilot/SupportPilot-{key}.pdf")
        assert sentence in extract_pages(pdf.read_bytes())[0][1]
    with open("ai/evaluation/pilot.csv", encoding="utf8") as stream:
        cases = list(csv.DictReader(stream))
    assert len(cases) >= 15 and all(not c.get(None) and (not c["expected"] or c["expected"] in sources) for c in cases)
    caplog.set_level(logging.INFO, logger="supportpilot.ai")
    failures = []
    with TestClient(app) as api:
        for case in cases:
            provider, expected = case["provider"], case["expected"]
            monkeypatch.setenv("AI_PROVIDER", provider)
            monkeypatch.setenv("AI_APPROVED_MODEL", provider + "/" + models[provider.upper()+"_MODEL"])
            # Cases 1 and 2 intentionally exercise a follow-up in the same session.
            if int(case["id"]) % 5 == 1:
                session = api.post("/help/supportpilot/sessions")
                session.raise_for_status()
                token = session.json()["token"]
            caplog.clear()
            response = api.post("/help/supportpilot/chat", json={"token":token, "question":case["question"]})
            response.raise_for_status()
            data = response.json()
            stats = [json.loads(r.getMessage()) for r in caplog.records if r.name == "supportpilot.ai"]
            ok = (data["mode"] == "answer" and data["text"] == expected and
                  data["sources"] == [{"page":1, "excerpt":expected}]) if expected else (
                  data["mode"] == "escalate" and data["sources"] == [])
            print(case["id"], provider, ok, data["text"], stats, flush=True)
            if not ok:
                failures.append(case["id"])
    assert not failures, failures
