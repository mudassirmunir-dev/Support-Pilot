"""Select exactly one configured provider. Never retry or switch providers."""
import os
from pathlib import Path

import httpx
from dotenv import dotenv_values

from ai.providers import gemini, groq


def generate(prompt: str, provider: str | None = None, client: httpx.Client | None = None, *, metrics=None) -> str:
    config = {**os.environ, **dotenv_values(Path(__file__).resolve().parents[1] / ".env")}
    name = provider or os.getenv("AI_PROVIDER") or config.get("AI_PROVIDER") or "gemini"
    if provider is None and config.get("AI_APPROVED_MODEL") != f"{name}/{config.get(name.upper() + '_MODEL')}":
        raise ValueError("External generation is disabled for this model.")
    adapter = {"gemini": gemini, "groq": groq}.get(name)
    if not adapter:
        raise ValueError("Unknown provider.")
    key = config.get(f"{name.upper()}_API_KEY")
    model = config.get(f"{name.upper()}_MODEL")
    if not key or not model:
        raise ValueError("Missing provider configuration.")
    if client is not None:
        return adapter.complete(client, key, model, prompt, metrics)
    with httpx.Client(timeout=20) as connection:
        return adapter.complete(connection, key, model, prompt, metrics)
