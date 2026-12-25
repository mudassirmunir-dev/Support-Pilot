"""One Gemini generateContent request."""
import httpx


def complete(client: httpx.Client, key: str, model: str, prompt: str, metrics=None) -> str:
    response = client.post(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        headers={"x-goog-api-key": key},
        json={"contents": [{"parts": [{"text": prompt}]}],
              **({"generationConfig": {"responseMimeType": "application/json", "temperature": 0}}
                 if metrics is not None else {})},
    )
    response.raise_for_status()
    data = response.json()
    if metrics is not None:
        metrics["tokens"] = data.get("usageMetadata", {}).get("totalTokenCount")
    return data["candidates"][0]["content"]["parts"][0]["text"]
