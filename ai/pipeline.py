"""Ground responses in the caller's retrieved policy passages."""
import json
import re
from collections.abc import Callable

import httpx

from ai.generate import generate
from ai.prompts import build_prompt
from ai.retrieve import Match, Search, retrieve

MIN_SCORE = 0.40
TOPICS = {
    "returns": r"\b(return\w*|refund\w*)\b",
    "shipping": r"\b(ship\w*|dispatch\w*)\b",
}


def escalate() -> dict:
    return {"mode": "escalate", "text": "I couldn't verify this from the policies. "
            "Would you like to open a support ticket?", "sources": []}


def cited(mode: str, match: Match, sentence: str) -> dict:
    source = {"file": match.passage.file, "page": match.passage.page, "excerpt": sentence}
    text = f"Policy excerpt: {sentence}" if mode == "excerpt" else sentence
    return {"mode": mode, "text": text, "sources": [source]}


def sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text) if s.strip()]


def time_evidence(question, matches):
    """Detect incompatible deadlines even when the provider is unavailable."""
    facts = []
    for pattern in TOPICS.values():
        if not re.search(pattern, question, re.I):
            continue
        for match in matches:
            for line in sentences(match.passage.text):
                if re.search(pattern, line, re.I):
                    for duration in re.findall(r"\b\d+[ -]+(?:business[ -]+)?days?\b", line, re.I):
                        facts.append((duration.lower().replace("-", " ").rstrip("s"), match, line))
    return facts


def answer(question: str, *, workspace_id: str, store: Search,
           complete: Callable[[str], str] = generate) -> dict:
    # Permission and database errors must propagate, never become policy excerpts.
    matches = retrieve(question, workspace_id=workspace_id, store=store)
    evidence = [m for m in matches if m.score >= MIN_SCORE and m.passage.text.strip()]
    if not evidence:
        return escalate()
    facts = time_evidence(question, evidence)
    if len({duration for duration, _, _ in facts}) > 1:
        return escalate()
    prompt = build_prompt(question, [m.passage.text for m in evidence])
    try:
        raw = complete(prompt)
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        # On outage, quote only an identifiable deadline for a timing question.
        if facts and re.search(r"\b(how long|how many days|when|window|deadline)\b", question, re.I):
            _, match, line = facts[0]
            return cited("excerpt", match, line)
        return escalate()

    try:
        result = json.loads(raw)
    except (ValueError, TypeError):
        return escalate()
    if not isinstance(result, dict) or result.get("escalate"):
        return escalate()
    number = result.get("source")
    if type(number) is not int or not 1 <= number <= len(evidence):
        return escalate()
    match = evidence[number - 1]
    sentence = result.get("answer")
    if not isinstance(sentence, str) or sentence not in sentences(match.passage.text):
        return escalate()
    return cited("answer", match, sentence)
