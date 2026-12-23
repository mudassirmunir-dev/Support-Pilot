from uuid import UUID

from fastapi import APIRouter

from ..auth import CurrentSession

router = APIRouter(tags=["Account"])


@router.get("/me")
def get_me(session: CurrentSession) -> dict[str, UUID]:
    return {"user_id": session.user_id}
