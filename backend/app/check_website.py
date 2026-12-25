"""Compare the release PDFs with enforced quotas and the published official portal."""
import argparse
import re
from hashlib import sha256
from pathlib import Path

from fastapi import HTTPException

from ai.ingest import extract_pages
from .config import settings
from .supabase_client import backend_rpc


def read_documents(folder: Path):
    return {name: (folder / f"SupportPilot-{name}.pdf").read_bytes()
            for name in ("policy", "rules", "pricing")}


def validate_limits(text, plans):
    # Compare all occurrences, so a stale duplicate cannot mask a matching line.
    copy = " ".join(text.split())
    for plan in ("free", "pro"):
        for metric, phrase in (
            ("monthly_requests", r"questions per workspace per month"),
            ("documents", r"documents per workspace"),
        ):
            pattern = rf"\b{plan} plan allows (?:up to )?([\d,]+) {phrase}\b"
            amounts = re.findall(pattern, copy, re.I)
            expected = plans[plan][metric]
            if not amounts or any(n not in (str(expected), f"{expected:,}") for n in amounts):
                raise ValueError(f"Review {plan} {metric} in the pricing PDF")


def check_publication(documents):
    pricing = " ".join(text for _, text in extract_pages(documents["pricing"]))
    validate_limits(pricing, backend_rpc("plan_catalog", {}))
    if not settings.supportpilot_owner_id or not settings.supportpilot_workspace_id:
        raise ValueError("Official owner and workspace are not configured")
    if backend_rpc("website_ready", {
        "w": str(settings.supportpilot_workspace_id),
        "expected_owner": str(settings.supportpilot_owner_id),
        "website_origin": settings.frontend_origin,
        "hashes": [sha256(pdf).hexdigest() for pdf in documents.values()],
    }) is not True:
        raise ValueError("Check verified creator, publication, origin, escalation and selected PDF versions")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, nargs="?", default=Path("frontend/public/pilot"))
    try:
        check_publication(read_documents(parser.parse_args().folder))
    except (ValueError, HTTPException, OSError) as exc:
        raise SystemExit(f"BLOCKED {exc}") from None
    print("Published files and quotas match. Approval and external delivery still need verification.")
