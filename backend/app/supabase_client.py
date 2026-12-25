import httpx
from fastapi import HTTPException

from .auth import Session
from .config import settings


def check_supabase_api() -> bool:
    """Check the application database without returning customer records."""
    base_url = str(settings.supabase_url).rstrip("/")
    service_key = settings.supabase_service_role_key
    if service_key:
        key = service_key.get_secret_value()
        url = f"{base_url}/rest/v1/workspaces"
        headers = {"apikey": key, "Authorization": f"Bearer {key}"}
        params = {"select": "id", "limit": "0"}
    else:
        url = f"{base_url}/rest/v1/"
        headers = {"apikey": settings.supabase_publishable_key.get_secret_value()}
        params = None
    try:
        response = httpx.get(
            url, params=params, headers=headers,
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
                401,
                "Sign in with a valid access token",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if response.status_code == 403:
            raise HTTPException(403, "Workspace operation denied")
        response.raise_for_status()
    except httpx.HTTPError:
        raise HTTPException(502, "Workspace database request failed") from None
    return response


def backend_rpc(function_name: str, body: dict[str, object]):
    """Call a database function reserved for the backend."""
    service_key = settings.supabase_service_role_key
    if service_key is None or not service_key.get_secret_value():
        raise HTTPException(503, "Backend database credentials are missing")

    key = service_key.get_secret_value()
    base_url = str(settings.supabase_url).rstrip("/")

    try:
        response = httpx.post(
            f"{base_url}/rest/v1/rpc/{function_name}",
            json=body,
            headers={
                "apikey": key,
                "Authorization": f"Bearer {key}",
            },
            timeout=15.0,
        )
        if response.status_code == 403:
            raise HTTPException(403, "Workspace operation denied")
        if response.status_code == 409:
            raise HTTPException(409, "Already exists or changed. Refresh and retry.")
        if response.status_code == 429:
            raise HTTPException(429, "Request or plan limit reached.")
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502, "Backend database request failed") from None
