"""One Groq chat completion request."""
import httpx


def complete(client: httpx.Client, key: str, model: str, prompt: str, metrics=None) -> str:
    response = client.post(
        "https://api.groq.com/openai/v1/chat/completions",
        headers={"Authorization": f"Bearer {key}"},
        json={"model": model,
              **({"temperature": 0, "response_format": {"type": "json_object"}}
                 if metrics is not None else {}),
              "messages": [{"role": "user", "content": prompt}]},
    )
    response.raise_for_status()
    data = response.json()
    if metrics is not None:
        metrics["tokens"] = data.get("usage", {}).get("total_tokens")
    return data["choices"][0]["message"]["content"]
