"""Read text uploads while retaining one-based PDF page numbers."""
import pymupdf

MAX_BYTES = 5 * 1024 * 1024


def extract_pages(pdf: bytes) -> list[tuple[int, str]]:
    if not pdf or len(pdf) > MAX_BYTES:
        raise ValueError("Provide a non-empty PDF up to 5 MB.")
    try:
        with pymupdf.open(stream=pdf, filetype="pdf") as doc:
            if not doc.is_pdf or doc.needs_pass:
                raise ValueError("Provide an unlocked PDF.")
            if doc.page_count > 100:
                raise ValueError("Split this document into PDFs of at most 100 pages.")
            characters = 0
            pages = []
            for number, page in enumerate(doc, 1):
                text = page.get_text("text", sort=True).strip()
                characters += len(text)
                if characters > 200_000 or len(text) > 30_000:
                    raise ValueError("Split dense pages or upload a shorter policy.")
                if not text and page.get_images():
                    raise ValueError(f"Page {number} needs OCR. Upload a searchable PDF.")
                if text:
                    pages.append((number, text))
    except (pymupdf.FileDataError, RuntimeError) as exc:
        raise ValueError("Could not read PDF.") from exc
    if not pages:
        raise ValueError("PDF has no readable text. OCR is unavailable.")
    return pages
