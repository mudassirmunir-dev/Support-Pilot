"""Internal search results for generation. Never return raw rows to a browser."""
from dataclasses import dataclass
from typing import Protocol

import numpy as np

from ai.embeddings import embed
from ai.index import IndexedChunk, Passage


@dataclass(frozen=True)
class Match:
    passage: Passage
    score: float


class Search(Protocol):
    """Backend implementation must check membership and scope before ranking."""

    def search(self, workspace_id: str, vector: list[float], limit: int) -> list[Match]: ...


def retrieve(question: str, *, workspace_id: str, store: Search, limit: int = 3) -> list[Match]:
    if not workspace_id.strip() or not 1 <= limit <= 3:
        raise ValueError("Workspace and a limit from 1 to 3 are required.")
    vector = embed([question])[0].tolist()
    matches = store.search(workspace_id, vector, limit)
    if any(m.passage.workspace_id != workspace_id for m in matches):
        raise PermissionError("Search returned an unauthorized passage.")
    return matches[:limit]


@dataclass
class LocalSearch:
    """In-memory demo only. Supply memberships from a trusted caller per session."""

    rows: list[IndexedChunk]
    memberships: frozenset[str]

    def search(self, workspace_id: str, vector: list[float], limit: int) -> list[Match]:
        if workspace_id not in self.memberships:
            raise PermissionError("Workspace access denied.")
        scoped = (row for row in self.rows if row.passage.workspace_id == workspace_id)
        matches = [Match(row.passage, float(np.dot(row.embedding, vector))) for row in scoped]
        return sorted(matches, key=lambda m: m.score, reverse=True)[:limit]
