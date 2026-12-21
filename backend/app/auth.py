from typing import Annotated
from uuid import UUID

import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, SecretStr

from .config import settings

bearer = HTTPBearer(auto_error=False)


class Session(BaseModel):
    user_id: UUID
    access_token: SecretStr


def require_session(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> Session:
    unauthorized = HTTPException(
        status_code=401,
        detail="Sign in with a valid access token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if not credentials or not credentials.credentials.strip():
        raise unauthorized

    token = credentials.credentials
    if not token.isascii() or any(c.isspace() for c in token):
        raise unauthorized

    # Supabase verifies the token. Only its response establishes the caller ID.
    try:
        response = httpx.get(
            f"{str(settings.supabase_url).rstrip('/')}/auth/v1/user",
            headers={
                "apikey": settings.supabase_publishable_key.get_secret_value(),
                "Authorization": f"Bearer {token}",
            },
            timeout=5.0,
        )
        if response.status_code in (400, 401, 403, 422):
            raise unauthorized
        response.raise_for_status()
        return Session(user_id=response.json()["id"], access_token=token)
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        raise HTTPException(503, "Authentication service unavailable") from None


CurrentSession = Annotated[Session, Depends(require_session)]
