from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, StringConstraints


class WorkspaceCreate(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class WorkspaceSummary(BaseModel):
    id: UUID
    name: str
    role: Literal["owner", "customer"]
