from fastapi import APIRouter

from ..auth import CurrentSession
from ..schemas import WorkspaceCreate, WorkspaceSummary
from ..supabase_client import workspace_request

router = APIRouter(prefix="/workspaces", tags=["Workspaces"])


@router.post("", status_code=201)
def create_workspace(payload: WorkspaceCreate, session: CurrentSession) -> WorkspaceSummary:
    created = workspace_request(
        session, "POST", "rpc/create_workspace", body={"p_name": payload.name}
    ).json()
    return WorkspaceSummary(id=created["id"], name=created["name"], role="owner")


@router.get("")
def list_workspaces(session: CurrentSession) -> list[WorkspaceSummary]:
    memberships = workspace_request(
        session,
        "GET",
        "memberships",
        params={
            "select": "role,workspaces!inner(id,name)",
            "user_id": f"eq.{session.user_id}",
            "order": "workspace_id",
        },
    ).json()
    return [
        WorkspaceSummary(**membership["workspaces"], role=membership["role"])
        for membership in memberships
    ]
