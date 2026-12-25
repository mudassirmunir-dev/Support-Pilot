from uuid import uuid4

from pydantic import SecretStr

from backend.app.config import Settings
from backend.app.preflight import blockers, https_origin


def test_hosted_preflight():
    config = Settings(
        _env_file=None, supabase_url="https://demo.example", supabase_publishable_key="public",
        supabase_service_role_key="private", frontend_origin="https://site.example",
        supportpilot_owner_id=uuid4(), supportpilot_workspace_id=uuid4(), platform_admins=str(uuid4()),
        mail_mode="resend", mail_from="test@site.example", resend_key="fixture", link_secret="x"*40,
        guest_origins="", stripe_test_key=None, stripe_webhook_secret=None, stripe_price_id="",
    )
    assert blockers(config) == []
    config.supabase_service_role_key = config.supabase_publishable_key
    assert len(blockers(config)) == 1
    config.supabase_service_role_key = SecretStr("private")
    config.stripe_test_key = SecretStr("sk_live_fixture")
    config.supportpilot_owner_id = None
    config.guest_origins = "http://localhost"
    config.mail_mode = "mailpit"
    assert len(blockers(config)) == 4
    assert "sk_live_fixture" not in repr(blockers(config))


def test_origin_rejects_paths_or_credentials():
    for value in ("http://web.example", "https://web.example/", "https://user@web.example",
                  "https://web.example?query", "https://web.example:bad"):
        assert not https_origin(value)
