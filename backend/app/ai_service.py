"""Shared, scoped orchestration. The database owns authorization and quota."""
import re
from time import monotonic
from uuid import UUID, uuid4

from fastapi import HTTPException

from ai.generate import generate
from ai.pipeline import answer, escalate
from .auth import Session
from .supabase_client import backend_rpc
from .workspace_access import WorkspaceSearch, require_workspace_role

PRIVATE = re.compile(
    r"@|\d{5,}|(?:\d[\s-]*){8,}|\b(?:my|our)\s+(?:account|balance|password|invoice|payment|subscription)"
    r"|\b(?:order|tracking)\s*(?:#|id|number)|\b(?:where is|track|look up|check|cancel|change|status of)"
    r".{0,25}\b(?:order|refund|package|parcel|shipment|account)\b", re.I
)


def respond(workspace, question, store, *, actor=None, guest=None, request_id=None, stats=None):
    started = monotonic()
    metrics = stats if stats is not None else {}
    metrics.update(provider_errors=0, provider_calls=0)
    context = backend_rpc("begin_ai", dict(w=workspace, actor=actor, guest_digest=guest,
                                           rid=str(request_id or uuid4())))
    if PRIVATE.search(question):
        result = escalate()
        result["text"] = "Please use verified customer support for account or order details."
    else:
        if context.get("topic") and re.fullmatch(r"(?:and )?how (?:long|much|many days)\??", question, re.I):
            question += " (" + context["topic"] + ")"
        follow_up = re.fullmatch(r"(?:and |what about )?(?:on |for )?(?:the )?(free|pro)(?: plan)?\??", question, re.I)
        if follow_up and context.get("topic") in ("questions", "documents"):
            question = f"How many {context['topic']} does the {follow_up[1]} plan allow?"
        topic = re.search(r"\b(shipping|returns?|refunds?|tracking|questions|documents)\b", question, re.I)
        metrics["topic"] = topic[0].lower() if topic else None
        result = answer(question, workspace_id=workspace, store=store, metrics=metrics,
                        complete=lambda prompt: generate(prompt, metrics=metrics))
        if result["mode"] == "escalate":
            result["text"] = {
                "friendly": "I couldn’t confirm that. Would you like help from the team?",
                "formal": "The policy does not confirm this. Please request assistance from support.",
                "concise": "Policy unclear. Contact support.",
            }.get(context.get("tone"), result["text"])
        if metrics.get("decision") == "unavailable":
            result["text"] = "I couldn't check the policies just now. Please try again. No ticket was opened."
        elif metrics.get("decision") == "clarify":
            result["text"] = "Could you add a little more detail about what you need help with?"
        elif metrics.get("decision") == "missing":
            result["text"] = "I couldn't find that in the published policies. Please contact the business."
    metrics["ms"] = round((monotonic() - started) * 1000)
    return result


def answer_question(session: Session, workspace_id: UUID, question: str, **options) -> dict:
    require_workspace_role(session, workspace_id)
    if not question.strip():
        raise HTTPException(422, "Question cannot be empty")
    return respond(str(workspace_id), question.strip(), WorkspaceSearch(session),
                   actor=str(session.user_id), **options)
