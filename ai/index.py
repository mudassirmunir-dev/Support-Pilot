"""Prepare rows for storage after the backend authorizes the owner."""
from dataclasses import dataclass
from threading import BoundedSemaphore
from time import monotonic

import numpy as np

from ai.chunking import chunk_page
from ai.embeddings import DIMENSION, embed
from ai.ingest import extract_pages


@dataclass(frozen=True)
class Passage:
    workspace_id: str
    document_id: str
    file: str
    page: int
    text: str
    version: str | None = None


@dataclass
class IndexedChunk:
    passage: Passage
    embedding: list[float]


_capacity = BoundedSemaphore(1)


def index_pdf(pdf: bytes, *, workspace_id: str, document_id: str, file: str) -> list[IndexedChunk]:
    if not _capacity.acquire(timeout=5):
        raise TimeoutError("Indexer busy. Retry shortly.")
    try:
        return _build(pdf, workspace_id=workspace_id, document_id=document_id, file=file)
    finally:
        _capacity.release()


def _build(pdf: bytes, *, workspace_id: str, document_id: str, file: str) -> list[IndexedChunk]:
    if not all(field.strip() for field in (workspace_id, document_id, file)):
        raise ValueError("Workspace, document and file are required.")
    deadline = monotonic() + 180
    passages = [
        Passage(workspace_id, document_id, file, number, chunk)
        for number, text in extract_pages(pdf)
        for chunk in chunk_page(text)
    ]
    if not passages or len(passages) > 256:
        raise ValueError("Supply readable text and split policies longer than 256 passages.")
    rows = []
    for offset in range(0, len(passages), 16):
        if monotonic() >= deadline:
            raise TimeoutError("Indexing timed out. Upload a shorter policy.")
        batch = passages[offset:offset + 16]
        vectors = embed([p.text for p in batch])
        if (vectors.shape != (len(batch), DIMENSION) or not np.isfinite(vectors).all()
                or not np.allclose(np.linalg.norm(vectors, axis=1), 1, atol=1e-4)):
            raise ValueError("Invalid embedding. Check the configured model.")
        rows.extend(IndexedChunk(p, v.tolist()) for p, v in zip(batch, vectors, strict=True))
    if monotonic() >= deadline:
        raise TimeoutError("Indexing timed out. Upload a shorter policy.")
    return rows
