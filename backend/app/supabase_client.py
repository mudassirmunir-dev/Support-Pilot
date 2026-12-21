import httpx
from fastapi import HTTPException

from .auth import Session
from .config import settings


def check_supabase_api() -> bool:
    """Check the public REST API without reading customer records."""
    base_url = str(settings.supabase_url).rstrip("/")
    try:
        response = httpx.get(
            f"{base_url}/rest/v1/",
            headers={"apikey": settings.supabase_publishable_key.get_secret_value()},
            timeout=5.0,
        )
    except httpx.RequestError:
        return False
    return response.status_code == 200


def workspace_request(
    session: Session,
    method: str,
    path: str,
    *,
    params: dict[str, str] | None = None,
    body: dict[str, str] | None = None,
) -> httpx.Response:
    """Use the caller's token so PostgreSQL applies their row permissions."""
    base_url = str(settings.supabase_url).rstrip("/")
    try:
        response = httpx.request(
            method,
            f"{base_url}/rest/v1/{path}",
            params=params,
            json=body,
            headers={
                "apikey": settings.supabase_publishable_key.get_secret_value(),
                "Authorization": f"Bearer {session.access_token.get_secret_value()}",
            },
            timeout=5.0,
        )
        if response.status_code == 401:
            raise HTTPException(
                401, "Sign in with a valid access token", headers={"WWW-Authenticate": "Bearer"}
            )
        if response.status_code == 403:
            raise HTTPException(403, "Workspace operation denied")
        response.raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(502, "Workspace database request failed") from None
    return response
