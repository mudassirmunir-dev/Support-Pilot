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
