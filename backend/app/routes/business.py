from hashlib import sha256
from hmac import compare_digest
from typing import Literal
from unicodedata import normalize
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel, ConfigDict, EmailStr, Field, HttpUrl, model_validator

from ai.index import Passage
from ai.embeddings import embed
from ai.pipeline import sentences
from ..ai_service import respond
from ai.retrieve import Match

from ..auth import CurrentSession
from ..config import settings
from ..mail import signed
from ..supabase_client import backend_rpc
from .chat import Question

router = APIRouter(tags=["Business"])
base = "/workspaces/{w}"


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Invite(Input):
    email: EmailStr


class Token(Input):
    token: str = Field(min_length=32, max_length=160, pattern=r"^[a-zA-Z0-9_.-]+$")


class Role(Input):
    role: Literal["owner", "customer"]


class Portal(Input):
    slug: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{1,62}$")
    published: bool
    documents: set[UUID] = Field(max_length=100)
    origins: set[str] = Field(min_length=1, max_length=20)
    assistant_name: str = Field(default="Support", min_length=1, max_length=60)
    personality: Literal["friendly", "formal", "concise"] = "friendly"
    greeting: str = Field(default="How can we help?", max_length=300)
    hours: str = Field(default="", max_length=160)
    theme: str = Field(default="#125f50", pattern=r"^#[a-fA-F0-9]{6}$")
    logo: HttpUrl | None = None
    escalation: bool = True

    @model_validator(mode="after")
    def check_publish(self):
        if self.published and not self.documents:
            raise ValueError("Select public documents")
        if self.logo and self.logo.scheme != "https":
            raise ValueError("Use an HTTPS logo")
        for origin in self.origins:
            url = HttpUrl(origin)
            if (
                url.username
                or url.password
                or str(url) != origin + "/"
                or url.path != "/"
            ):
                raise ValueError("Use exact origins without trailing slashes")
            if url.scheme != "https" and url.host not in ("localhost", "127.0.0.1"):
                raise ValueError("HTTPS required")
        return self


def digest(token):
    return sha256(token.encode()).hexdigest()


def business(session, w, op, **data):
    return backend_rpc(
        "business_action",
        {
            "actor": str(session.user_id),
            "w": str(w) if w else None,
            "op": op,
            "data": data,
        },
    )


@router.get(base + "/members")
def members(
    w: UUID, session: CurrentSession,
    offset: int = Query(0, ge=0), limit: int | None = Query(None, ge=1, le=100),
):
    rows = business(session, w, "members")
    rows.sort(key=lambda row: (row["status"], row["id"]))
    return rows[offset:offset + limit] if limit else rows[offset:]


def issue(session, w, op, **data):
    job = uuid4()
    token = signed("invite", job)
    business(session, w, op, job=str(job), digest=digest(token), **data)
    return {"token": token}


@router.post(base + "/invitations")
def invite(w: UUID, body: Invite, session: CurrentSession):
    return issue(session, w, "invite", email=body.email)


@router.post(base + "/invitations/{target}/{op}")
def manage(
    w: UUID, target: UUID, op: Literal["resend", "revoke"], session: CurrentSession
):
    return (issue if op == "resend" else business)(session, w, op, id=str(target))


@router.post("/invitations/{op}")
def join(op: Literal["preview", "accept"], body: Token, session: CurrentSession):
    return business(session, None, op, digest=digest(body.token))


@router.post(base + "/members/{target}/remove")
def remove(w: UUID, target: UUID, session: CurrentSession):
    return business(session, w, "remove", id=str(target))


@router.patch(base + "/members/{target}")
def role(w: UUID, target: UUID, body: Role, session: CurrentSession):
    return business(session, w, "role", id=str(target), role=body.role)


@router.get(base + "/assistant")
def settings_for(w: UUID, session: CurrentSession):
    return business(session, w, "settings")


@router.put(base + "/assistant")
def configure(w: UUID, body: Portal, session: CurrentSession):
    enabled = {settings.frontend_origin, *settings.guest_origins.split(",")}
    if body.origins - enabled:
        raise HTTPException(422, "Origin is not enabled by this deployment")
    if body.published and body.slug != "supportpilot" and reserved_name(body.assistant_name):
        raise HTTPException(403, "Reserved assistant name")
    if body.published and body.slug == "supportpilot" and settings.frontend_origin not in body.origins:
        raise HTTPException(422, "Include the website origin")
    return business(session, w, "configure", **official_binding(), **body.model_dump(mode="json"))


def reserved_name(value: str) -> bool:
    label = normalize("NFKC", value).casefold()
    return "supportpilot" in "".join(ch for ch in label if ch.isalnum())


def official_binding():
    return {
        "official_owner": str(settings.supportpilot_owner_id) if settings.supportpilot_owner_id else None,
        "official_workspace": str(settings.supportpilot_workspace_id) if settings.supportpilot_workspace_id else None,
    }


class Event(Input):
    action: Literal["reply", "follow_up", "reopen", "assigned"]
    text: str = Field(min_length=1, max_length=4000)
    request_id: UUID
    assignee: UUID | None = None


def ticket(session, w, tid, data):
    return backend_rpc(
        "ticket_action",
        {"actor": str(session.user_id), "w": str(w), "tid": str(tid), "data": data},
    )


@router.post(base + "/tickets/{tid}/events")
def update(w: UUID, tid: UUID, body: Event, session: CurrentSession):
    return ticket(session, w, tid, body.model_dump(mode="json"))


@router.get(base + "/tickets/{tid}")
def transcript(w: UUID, tid: UUID, session: CurrentSession):
    return ticket(session, w, tid, {"action": "history"})


@router.post("/track")
def tracking(body: Token):
    try:
        job = UUID(body.token.split(".")[0])
    except ValueError:
        raise HTTPException(403, "Invalid link") from None
    if not compare_digest(body.token, signed("track", job)):
        raise HTTPException(403, "Invalid link")
    result = backend_rpc("mail_action", {"op": "track", "data": {"id": str(job)}})
    if not result:
        raise HTTPException(403, "Invalid link")
    return result


class Guest:
    def __init__(self, request, slug, token):
        self.slug = slug
        self.data = {
            "origin": request.headers.get("origin") or settings.frontend_origin,
            "ip": digest(request.client.host),
            "digest": digest(token),
        }

        if slug == "supportpilot":
            self.data.update(official_binding())

    def call(self, op, **extra):
        return backend_rpc(
            "portal_action",
            {"handle": self.slug, "op": op, "data": {**self.data, **extra}},
        )

    def search(self, workspace_id, vector, limit):
        matches = [
            Match(
                Passage(
                    workspace_id,
                    row["document_id"],
                    row["filename"],
                    row["page_number"],
                    row["content"],
                    row["document_id"],
                ),
                row["score"],
            )
            for row in self.call("search", vector=vector)[:limit]
        ]
        # Compare short questions to individual sentences as well as the whole page.
        # Keep full passages for the model to see conditions and contradictions.
        candidates = [(i, s) for i, match in enumerate(matches)
                      for s in sentences(match.passage.text)[:24] if s.endswith((".", ":")) and len(s) >= 15]
        if candidates:
            scores = embed([s for _, s in candidates]) @ vector
            for (i, _), score in zip(candidates, scores):
                if score > matches[i].score:
                    matches[i] = Match(matches[i].passage, float(score))
        return sorted(matches, key=lambda m: m.score, reverse=True)


@router.post("/help/{slug}/sessions")
def start(slug: str, request: Request, parent_origin: str | None = None):
    if parent_origin is not None and not backend_rpc("embed_allowed", {
        "handle": slug, "parent_origin": parent_origin
    }):
        raise HTTPException(403, "Embedding unavailable")
    from secrets import token_urlsafe

    token = token_urlsafe(32)
    info = Guest(request, slug, token).call("start")
    official = slug == "supportpilot"
    if not official and any(reserved_name(info.get(k, "")) for k in ("name", "assistant_name")):
        raise HTTPException(403, "Reserved public identity")
    return {
        **info, "official": official,
        "escalation": info["escalation"] and mail_enabled(), "token": token,
    }


def mail_enabled():
    return bool(
        settings.link_secret
        and len(settings.link_secret.get_secret_value()) >= 32
        and (
            settings.mail_mode == "mailpit"
            or (
                settings.mail_mode == "resend"
                and settings.resend_key
                and settings.frontend_origin.startswith("https://")
            )
        )
    )


class GuestQuestion(Token, Question):
    pass


@router.post("/help/{slug}/chat")
def ask(slug: str, request: Request, body: GuestQuestion):
    guest = Guest(request, slug, body.token)
    w = guest.call("ask")["workspace_id"]
    stats = {}
    result = respond(w, body.question, guest, guest=guest.data["digest"], request_id=body.request_id, stats=stats)
    saved = backend_rpc("finish_ai", dict(w=w, actor=None, rid=str(body.request_id), handle=slug,
                        stats=stats, data={**guest.data, "result": result, "question": body.question}))
    sources = [{"page": s["page"], "excerpt": s["excerpt"]} for s in result["sources"]]
    return {**saved, "text": result["text"], "mode": result["mode"], "sources": sources}


class Escalation(Token, Invite):
    message_id: UUID


class Contact(GuestQuestion, Invite):
    pass


@router.post("/help/{slug}/tickets")
def escalate(slug: str, request: Request, body: Escalation):
    if not mail_enabled():
        raise HTTPException(503, "Email tracking unavailable")
    return Guest(request, slug, body.token).call(
        "ticket", email=body.email, message_id=str(body.message_id)
    )


@router.post("/help/{slug}/contact")
def contact(slug: str, request: Request, body: Contact):
    if not mail_enabled():
        raise HTTPException(503, "Email tracking unavailable")
    return Guest(request, slug, body.token).call(
        "contact", email=body.email, question=body.question, request_id=str(body.request_id)
    )


@router.get(base + "/ai-usage")
def ai_usage(w: UUID, session: CurrentSession):
    return backend_rpc("ai_summary", {"w": str(w), "actor": str(session.user_id)})
