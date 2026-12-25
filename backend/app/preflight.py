"""Read-only hosted configuration checks. Never print settings or credentials."""
from urllib.parse import urlsplit
from uuid import UUID

from .config import Settings, settings


def https_origin(value: str) -> bool:
    try:
        url = urlsplit(value)
        return bool(url.scheme == "https" and url.hostname and url.port != 0
                    and not url.username and not url.password
                    and value == "https://" + url.netloc and not any(c.isspace() for c in value))
    except ValueError:
        return False


def blockers(config: Settings) -> list[str]:
    issues = []
    origins = [config.frontend_origin, *filter(None, config.guest_origins.split(","))]
    if not all(map(https_origin, origins)):
        issues.append("Use exact HTTPS website and guest origins")
    if not https_origin(str(config.supabase_url).rstrip("/")):
        issues.append("Use a hosted HTTPS Supabase URL")
    if (not config.supabase_service_role_key or not config.supabase_publishable_key
            or config.supabase_service_role_key == config.supabase_publishable_key):
        issues.append("Configure separate Supabase server and public keys")
    if not config.supportpilot_owner_id or not config.supportpilot_workspace_id:
        issues.append("Bind the approved owner and workspace")
    try:
        for user in config.platform_admins.split(","):
            UUID(user.strip())
    except ValueError:
        issues.append("Configure administrator UUIDs")
    if not config.link_secret or len(config.link_secret.get_secret_value()) < 32:
        issues.append("Configure a strong shared link secret")
    if (config.mail_mode != "resend" or not config.resend_key or "@" not in config.mail_from
            or config.mail_from.endswith("@example.org")):
        issues.append("Configure application mail with a verified sender")
    if config.stripe_test_key or config.stripe_webhook_secret or config.stripe_price_id:
        if not (config.stripe_test_key and config.stripe_test_key.get_secret_value().startswith("sk_test_")
                and config.stripe_price_id.startswith("price_") and config.stripe_webhook_secret):
            issues.append("Disable billing or configure a complete test-only sandbox")
    return issues


if __name__ == "__main__":
    problems = blockers(settings)
    for problem in problems:
        print("BLOCKED", problem)
    if problems:
        raise SystemExit(1)
    print("Configuration checks passed. External delivery, approvals and restore still require evidence.")
