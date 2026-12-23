"""Run one opt-in, fictional generation check per invocation."""
import argparse

import httpx
from ai.generate import generate

PROMPT = "North Store allows returns within 14 days. Reply with the number of days in digits only."


def probe(provider, client):
    answer = generate(PROMPT, provider, client)
    return isinstance(answer, str) and answer.strip() == "14"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider", choices=["gemini", "groq"])
    args = parser.parse_args()
    try:
        with httpx.Client(timeout=20) as client:
            if not probe(args.provider, client):
                raise SystemExit("Unexpected answer.")
    except httpx.HTTPStatusError as exc:
        raise SystemExit(f"Provider returned HTTP {exc.response.status_code}.") from None
    except (httpx.RequestError, KeyError, IndexError, TypeError, ValueError):
        raise SystemExit("Check API key, model, connection and response format.") from None
    print(f"{args.provider} live check passed.")
