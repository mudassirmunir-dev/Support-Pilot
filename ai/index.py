"""Prepare rows for storage after the backend authorizes the owner."""
from dataclasses import dataclass

from ai.chunking import chunk_page
from ai.embeddings import embed
from ai.ingest import extract_pages


@dataclass(frozen=True)
class Passage:
    workspace_id: str
    document_id: str
    file: str
    page: int
    text: str


@dataclass
class IndexedChunk:
    passage: Passage
    embedding: list[float]


def index_pdf(pdf: bytes, *, workspace_id: str, document_id: str, file: str) -> list[IndexedChunk]:
    if not all(field.strip() for field in (workspace_id, document_id, file)):
        raise ValueError("Workspace, document and file are required.")
    passages = [
        Passage(workspace_id, document_id, file, number, chunk)
        for number, text in extract_pages(pdf)
        for chunk in chunk_page(text)
    ]
    vectors = embed([p.text for p in passages])
    return [IndexedChunk(p, v.tolist()) for p, v in zip(passages, vectors, strict=True)]
