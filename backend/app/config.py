from pathlib import Path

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
    frontend_origin: str = "http://localhost:5173"


settings = Settings()
