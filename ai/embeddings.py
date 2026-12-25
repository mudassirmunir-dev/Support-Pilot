"""Use the same normalized CPU embeddings for policies and questions."""
from functools import lru_cache
import os

MODEL = "sentence-transformers/all-MiniLM-L6-v2"
DIMENSION = 384


@lru_cache(maxsize=1)
def _encoder():
    if os.getenv("EMBEDDING_MODEL") not in (None, "", MODEL):
        raise ValueError(f"Use {MODEL} for both indexing and querying.")
    if os.getenv("EMBEDDING_RUNTIME") == "onnx":
        from ai.onnx_encoder import OnnxEncoder

        return OnnxEncoder(os.environ["EMBEDDING_DIRECTORY"])

    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(MODEL, device="cpu")


def embed(texts: list[str]):
    if not texts or any(not text.strip() for text in texts):
        raise ValueError("Supply non-empty text for each embedding.")
    vectors = _encoder().encode(texts, normalize_embeddings=True, convert_to_numpy=True)
    if vectors.shape != (len(texts), DIMENSION):
        raise ValueError(f"Expected {DIMENSION} values per embedding.")
    return vectors
