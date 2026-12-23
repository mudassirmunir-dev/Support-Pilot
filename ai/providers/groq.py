"""One Groq chat completion request."""
import httpx


def complete(client: httpx.Client, key: str, model: str, prompt: str) -> str:
    response = client.post(
        "https://api.groq.com/openai/v1/chat/completions",
        headers={"Authorization": f"Bearer {key}"},
        json={"model": model, "messages": [{"role": "user", "content": prompt}]},
    )
    response.raise_for_status()
    return response.json()["choices"][0]["message"]["content"]
