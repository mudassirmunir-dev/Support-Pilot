"""Run one opt-in, fictional generation check per invocation."""
import argparse
import os
from pathlib import Path

import httpx
from dotenv import load_dotenv

PROMPT = "North Store allows returns within 14 days. Reply with the number of days in digits only."


def probe(provider, client):
    key = os.getenv(f"{provider.upper()}_API_KEY")
    model = os.getenv(f"{provider.upper()}_MODEL")
    if not key or not model:
        raise ValueError(f"Set {provider.upper()}_API_KEY and {provider.upper()}_MODEL.")
    if provider == "gemini":
        response = client.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            headers={"x-goog-api-key": key},
            json={"contents": [{"parts": [{"text": PROMPT}]}]},
        )
        response.raise_for_status()
        answer = response.json()["candidates"][0]["content"]["parts"][0]["text"]
    elif provider == "groq":
        response = client.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {key}"},
            json={"model": model, "messages": [{"role": "user", "content": PROMPT}]},
        )
        response.raise_for_status()
        answer = response.json()["choices"][0]["message"]["content"]
    else:
        raise ValueError("Unknown provider.")
    return isinstance(answer, str) and answer.strip() == "14"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider", choices=["gemini", "groq"])
    args = parser.parse_args()
    load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)
    try:
        with httpx.Client(timeout=20) as client:
            if not probe(args.provider, client):
                raise SystemExit("Unexpected answer.")
    except httpx.HTTPStatusError as exc:
        raise SystemExit(f"Provider returned HTTP {exc.response.status_code}.") from None
    except (httpx.RequestError, KeyError, IndexError, TypeError, ValueError):
        raise SystemExit("Check API key, model, connection and response format.") from None
    print(f"{args.provider} live check passed.")
