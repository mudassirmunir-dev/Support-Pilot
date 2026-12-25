from typing import Literal
from uuid import UUID
from fastapi import Query

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from ..auth import CurrentSession
from ..supabase_client import workspace_request
from ..workspace_access import require_workspace_owner, require_workspace_role
from .chat import require_customer

router = APIRouter(prefix="/workspaces/{workspace_id}/tickets", tags=["Tickets"])


class TicketRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message_id: UUID


class OwnerReply(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    reply: str = Field(min_length=1, max_length=4000)


@router.post("")
def open_ticket(workspace_id: UUID, payload: TicketRequest, session: CurrentSession):
    require_customer(session, workspace_id)
    ticket = workspace_request(
        session,
        "POST",
        "rpc/open_ticket",
        body={
            "p_workspace": str(workspace_id),
            "p_message": str(payload.message_id),
        },
    ).json()
    if not ticket:
        raise HTTPException(404, "Message unavailable")
    return ticket


@router.get("")
def list_tickets(
    workspace_id: UUID,
    session: CurrentSession,
    status: Literal["Open", "Resolved"] | None = None,
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
):
    role = require_workspace_role(session, workspace_id)
    params = {
        "workspace_id": f"eq.{workspace_id}",
        "select": "id,message_id,question,status,reply,created_at,events,assignee",
        "offset": str(offset),
        "limit": str(limit),
        "order": "created_at.desc,id",
    }
    if status:
        params["status"] = "eq." + status
    if role == "customer":
        params["customer_id"] = f"eq.{session.user_id}"
    return workspace_request(session, "GET", "tickets", params=params).json()


@router.patch("/{ticket_id}")
def resolve(
    workspace_id: UUID, ticket_id: UUID, payload: OwnerReply, session: CurrentSession
):
    require_workspace_owner(session, workspace_id)
    ticket = workspace_request(
        session,
        "POST",
        "rpc/resolve_ticket",
        body={
            "p_workspace": str(workspace_id),
            "p_ticket": str(ticket_id),
            "p_reply": payload.reply,
        },
    ).json()
    if not ticket:
        raise HTTPException(404, "Open ticket unavailable")
    return ticket
