from pathlib import Path
from uuid import UUID

from pydantic import AnyHttpUrl, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env",
        extra="ignore",
    )

    supabase_url: AnyHttpUrl
    supabase_publishable_key: SecretStr
    supabase_service_role_key: SecretStr | None = None
    guest_origins: str = ""
    link_secret: SecretStr | None = None
    supportpilot_owner_id: UUID | None = None
    supportpilot_workspace_id: UUID | None = None
    platform_admins: str = ""
    stripe_test_key: SecretStr | None = None
    stripe_webhook_secret: SecretStr | None = None
    stripe_price_id: str = ""
    mailpit_port: int = 54324
    mail_mode: str = "off"
    resend_key: SecretStr | None = None
    mail_from: str = "support@example.org"
    frontend_origin: str = "http://localhost:5173"


settings = Settings()
