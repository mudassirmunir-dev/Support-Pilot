import pymupdf
import pytest

from ai.ingest import MAX_BYTES, extract_pages
from ai.chunking import chunk_page


@pytest.mark.parametrize("content", [b"", b"invalid", b"x" * (MAX_BYTES + 1)], ids=["empty", "invalid", "oversized"])
def test_invalid_pdf(content):
    with pytest.raises(ValueError):
        extract_pages(content)


def test_blank_page_preserves_number():
    with pymupdf.open() as doc:
        doc.new_page()
        with pytest.raises(ValueError, match="no readable text"):
            extract_pages(doc.tobytes())
        doc.new_page().insert_text((50, 50), "Second page")
        assert extract_pages(doc.tobytes()) == [(2, "Second page")]
        locked = doc.tobytes(encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw="demo")
        with pytest.raises(ValueError, match="unlocked"):
            extract_pages(locked)


def test_windows_overlap_without_duplicate_tail():
    assert chunk_page("one two three four five", 3, 1) == ["one two three", "three four five"]
    assert [len(s.split()) for s in chunk_page("day " * 400)] == [200, 200, 60]
    with pytest.raises(ValueError):
        chunk_page("text", 5, 5)

def test_invalid_embeddings_and_deadline(monkeypatch):
    import numpy as np
    from ai import index

    monkeypatch.setattr(index, "extract_pages", lambda _: [(1, "Policy")])
    monkeypatch.setattr(index, "chunk_page", lambda text: [text])
    params = dict(workspace_id="one", document_id="two", file="file.pdf")
    for value in (0, np.nan, np.inf):
        monkeypatch.setattr(index, "embed", lambda _: np.full((1, 384), value))
        with pytest.raises(ValueError, match="Invalid embedding"):
            index.index_pdf(b"pdf", **params)
    monkeypatch.setattr(index, "monotonic", iter([0, 181]).__next__)
    with pytest.raises(TimeoutError):
        index.index_pdf(b"pdf", **params)


def test_mixed_scan_rejected():
    with pymupdf.open() as doc:
        doc.new_page().insert_text((72, 72), "Terms")
        image = doc[0].get_pixmap().tobytes()
        doc.new_page().insert_image(pymupdf.Rect(10, 10, 200, 200), stream=image)
        with pytest.raises(ValueError, match="Page 2 needs OCR"):
            extract_pages(doc.tobytes())
