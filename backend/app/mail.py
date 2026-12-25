"""Run python -m backend.app.mail periodically. Mail delivery is opt-in."""

import hashlib
import hmac
from uuid import UUID

import httpx
from fastapi import HTTPException

from .config import settings
from .supabase_client import backend_rpc


def signed(kind: str, job: UUID) -> str:
    secret = settings.link_secret
    if not secret or len(secret.get_secret_value()) < 32:
        raise HTTPException(503, "Email links are not configured")
    message = f"{kind}:{job}".encode()
    mac = hmac.new(
        secret.get_secret_value().encode(), message, hashlib.sha256
    ).hexdigest()
    return f"{job}.{mac}"


def drain(limit=50):
    if settings.mail_mode not in ("mailpit", "resend"):
        return 0
    signed("check", UUID(int=0))
    delivered = 0
    for _ in range(limit):
        job = backend_rpc("mail_action", {"op": "claim", "data": {}})
        if not job:
            break
        kind = job["kind"]
        link = settings.frontend_origin.rstrip("/") + "/"
        if kind == "invite":
            link += "#invite=" + signed("invite", job["id"])
        elif job["guest"] and kind in ("opened", "reply", "resolved"):
            link += "#track=" + signed("track", job["id"])
        title = "Workspace invitation" if kind == "invite" else "Ticket update: " + kind
        text = f"{title}. Open SupportPilot to review this update.\n{link}\nKeep this link private."
        try:
            if settings.mail_mode == "mailpit":
                r = httpx.post(
                    f"http://127.0.0.1:{settings.mailpit_port}/api/v1/send",
                    json={
                        "From": {"Email": settings.mail_from},
                        "To": [{"Email": job["recipient"]}],
                        "Subject": title,
                        "Text": text,
                        "MessageID": job["id"] + "@support.local",
                    },
                )
            else:
                if not settings.resend_key or not link.startswith("https://"):
                    raise RuntimeError("Configure HTTPS and Resend first")
                r = httpx.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": "Bearer "
                        + settings.resend_key.get_secret_value(),
                        "Idempotency-Key": job["id"],
                    },
                    json={
                        "from": settings.mail_from,
                        "to": [job["recipient"]],
                        "subject": title,
                        "text": text,
                    },
                )
            r.raise_for_status()
        except httpx.HTTPError:
            continue
        backend_rpc("mail_action", {"op": "sent", "data": {"id": job["id"]}})
        delivered += 1
    return delivered


if __name__ == "__main__":
    backend_rpc("prune_sessions", {})
    print("Delivered", drain())
