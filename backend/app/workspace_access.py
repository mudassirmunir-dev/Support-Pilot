from uuid import UUID

from fastapi import HTTPException

from ai.index import Passage
from ai.retrieve import Match, retrieve

from .auth import Session
from .supabase_client import backend_rpc, workspace_request


def require_workspace_role(session: Session, workspace_id: UUID) -> str:
    memberships = workspace_request(
        session,
        "GET",
        "memberships",
        params={
            "select": "role",
            "workspace_id": f"eq.{workspace_id}",
            "user_id": f"eq.{session.user_id}",
        },
    ).json()

    if not memberships:
        raise HTTPException(403, "Workspace access denied")

    return memberships[0]["role"]


def require_workspace_owner(session: Session, workspace_id: UUID) -> None:
    if require_workspace_role(session, workspace_id) != "owner":
        raise HTTPException(403, "Workspace owner access required")


class WorkspaceSearch:
    def __init__(self, session: Session):
        self.session = session

    def search(self, workspace_id: str, vector: list[float], limit: int) -> list[Match]:
        if not 1 <= limit <= 3:
            raise ValueError("Search limit must be between 1 and 3")
        require_workspace_role(self.session, UUID(workspace_id))
        rows = backend_rpc(
            "search_workspace_chunks",
            {
                "p_user_id": str(self.session.user_id),
                "p_workspace_id": workspace_id,
                "p_query": vector,
            },
        )
        return [
            Match(
                Passage(
                    workspace_id=row["workspace_id"],
                    document_id=row["document_id"],
                    file=row["filename"],
                    page=row["page_number"],
                    text=row["content"],
                    version=row["document_id"],
                ),
                score=row["score"],
            )
            for row in rows[:limit]
        ]


def search_workspace_chunks(
    session: Session, workspace_id: UUID, question: str
) -> list[dict]:
    require_workspace_role(session, workspace_id)
    if not question.strip():
        raise HTTPException(422, "Question cannot be empty")

    matches = retrieve(question.strip(), workspace_id=str(workspace_id), store=WorkspaceSearch(session))
    return [
        {
            "filename": match.passage.file,
            "page_number": match.passage.page,
            "content": match.passage.text,
            "document_id": match.passage.document_id,
            "score": match.score,
        }
        for match in matches
    ]
