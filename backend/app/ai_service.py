"""Call from the chat route after authentication, before message persistence."""
from uuid import UUID

from fastapi import HTTPException

from ai.pipeline import answer
from .auth import Session
from .workspace_access import WorkspaceSearch, require_workspace_role


def answer_question(session: Session, workspace_id: UUID, question: str) -> dict:
    require_workspace_role(session, workspace_id)
    if not question.strip():
        raise HTTPException(422, "Question cannot be empty")
    return answer(question.strip(), workspace_id=str(workspace_id), store=WorkspaceSearch(session))
