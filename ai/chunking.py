"""Slice original page text using MiniLM token offsets for exact citations."""
from ai.embeddings import _encoder


def chunk_page(text: str, size: int = 200, overlap: int = 30) -> list[str]:
    encoder = _encoder()
    tokenizer = encoder.tokenizer
    capacity = encoder.max_seq_length - tokenizer.num_special_tokens_to_add(pair=False)
    if not 0 <= overlap < size <= capacity:
        raise ValueError(f"Require 0 <= overlap < size <= {capacity}.")
    offsets = tokenizer(
        text, add_special_tokens=False, return_offsets_mapping=True, truncation=False, verbose=False
    )["offset_mapping"]
    chunks = []
    for start in range(0, len(offsets), size - overlap):
        end = min(start + size, len(offsets))
        chunks.append(text[offsets[start][0]:offsets[end - 1][1]])
        if end == len(offsets):
            break
    return chunks
