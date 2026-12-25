import pytest

from backend.app.check_website import validate_limits


def test_pricing_copy_must_match_enforcement():
    plans = {"free": {"monthly_requests": 100, "documents": 5},
             "pro": {"monthly_requests": 5000, "documents": 100}}
    copy = """
    The Free plan allows 100 questions per workspace per month.
    The Free plan allows up to 5 documents per workspace.
    The Pro plan allows 5,000 questions per workspace per month.
    The Pro plan allows up to 100 documents per workspace.
    """
    validate_limits(copy, plans)
    for bad in (copy.replace("5,000", "500"), copy.replace("Free", "Old"),
                copy + "The Pro plan allows up to 55 documents per workspace."):
        with pytest.raises(ValueError):
            validate_limits(bad, plans)
