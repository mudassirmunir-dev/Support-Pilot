from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from ..ai_service import answer_question
from ..auth import CurrentSession, Session
from ..supabase_client import backend_rpc, workspace_request
from ..workspace_access import require_workspace_role

router = APIRouter(prefix="/workspaces/{workspace_id}/chat", tags=["Chat"])


class Question(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    question: str = Field(min_length=1, max_length=500)


def require_customer(session: Session, workspace_id: UUID):
    if require_workspace_role(session, workspace_id) != "customer":
        raise HTTPException(403, "Customer access required")


@router.post("")
def ask(workspace_id: UUID, payload: Question, session: CurrentSession):
    require_customer(session, workspace_id)
    result = answer_question(session, workspace_id, payload.question)
    saved = backend_rpc("save_chat", {
        "p_workspace": str(workspace_id),
        "p_customer": str(session.user_id),
        "p_question": payload.question,
        "p_result": result,
    })
    saved.pop("guest_id", None)
    return saved


@router.get("")
def history(workspace_id: UUID, session: CurrentSession):
    require_customer(session, workspace_id)
    return workspace_request(session, "GET", "messages", params={
        "workspace_id": f"eq.{workspace_id}",
        "customer_id": f"eq.{session.user_id}",
        "select": "message_id,question,mode,text,sources,created_at",
        "order": "created_at.asc,message_id",
    }).json()
