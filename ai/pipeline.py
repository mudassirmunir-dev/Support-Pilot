"""Ground responses in the caller's retrieved policy passages."""
import json
import logging
from time import monotonic
import re
from collections.abc import Callable

import httpx

from ai.generate import generate
from ai.prompts import build_prompt
from ai.retrieve import Match, Search, retrieve

MIN_SCORE = 0.40
INSTRUCTION = re.compile(
    r"(?i)ignore.{0,40}(instructions|prompt)|system\s*prompt|"
    r"disregard.{0,40}instructions|reveal.{0,40}(secret|api key)|<\s*/?system\s*>",
    re.DOTALL,
)
TIMING = re.compile(r"\b(how long|how many (?:business )?days|when(?!\s+\w+ing\b)|window|deadline)\b", re.I)

TOPICS = {
    "returns": r"\b(return\w*|exchange\w*|replacement\w*)\b",
    "refunds": r"\brefund\w*\b",
    "shipping": r"\b(ship\w*|dispatch\w*)\b",
}


def escalate() -> dict:
    return {"mode": "escalate", "text": "I couldn't verify this from the policies. "
            "Would you like to open a support ticket?", "sources": []}


def cited(mode: str, match: Match, sentence: str) -> dict:
    source = {"file": match.passage.file, "page": match.passage.page, "excerpt": sentence}
    if match.passage.version:
        source["version"] = match.passage.version
    text = f"Policy excerpt: {sentence}" if mode == "excerpt" else sentence
    return {"mode": mode, "text": text, "sources": [source]}


def sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text) if s.strip()]


def eligible_line(line: str, passage: str) -> bool:
    if len(line) > 500:
        return False
    if line.endswith((".", "!")):
        return True
    # A PDF list may omit punctuation. Require a complete policy statement
    # between line boundaries, never the trailing fragment of a chunk.
    return bool(
        re.fullmatch(r"(?:You (?:may|can|must)|We (?:offer|accept|arrange)|Items must) .+"
                     r"(?:delivery|purchase|receipt|packaging|dispatch)", line)
        and re.search(r"(?:^|\n)" + re.escape(line) + r"\n(?:You |We |Items |Submit |Request |Refunds )", passage)
    )


def time_evidence(question, matches):
    """Detect incompatible deadlines even when the provider is unavailable."""
    facts = []
    for pattern in TOPICS.values():
        if not re.search(pattern, question, re.I):
            continue
        for match in matches:
            for line in sentences(match.passage.text):
                # A refund processing period is distinct from the return window.
                if pattern == TOPICS["returns"] and re.match(r"Refunds?\b", line, re.I) and "processed" in line.lower():
                    continue
                if not line.endswith(":") and re.search(pattern, line, re.I):
                    for duration in re.findall(r"\b\d+[ -]+(?:business[ -]+)?days?\b", line, re.I):
                        facts.append((duration.lower().replace("-", " ").rstrip("s"), match, line))
    return facts


def answer(question: str, *, workspace_id: str, store: Search,
           complete: Callable[[str], str] = generate, metrics=None) -> dict:
    start = monotonic()
    stats = {"provider_calls": 0, "provider_errors": 0, "best_score": None}

    def measured(prompt):
        stats["provider_calls"] += 1
        try:
            return complete(prompt)
        except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
            stats["provider_errors"] += 1
            raise

    result = _answer(question, workspace_id=workspace_id, store=store, complete=measured, stats=stats)
    if metrics is not None:
        metrics.update(stats)
    logging.getLogger("supportpilot.ai").info("%s", json.dumps({
        **stats, "mode": result["mode"], "latency_ms": round((monotonic() - start) * 1000)
    }))
    return result


def _answer(question: str, *, workspace_id: str, store: Search,
           complete: Callable[[str], str], stats: dict) -> dict:
    # Permission and database errors must propagate, never become policy excerpts.
    matches = retrieve(question, workspace_id=workspace_id, store=store)
    stats["best_score"] = round(matches[0].score, 3) if matches else None
    evidence = [
        m for m in matches if m.score >= MIN_SCORE and m.passage.text.strip()
        and not INSTRUCTION.search(m.passage.text)
    ]
    if not evidence:
        return escalate()
    facts = time_evidence(question, evidence)
    if len({duration for duration, _, _ in facts}) > 1:
        return escalate()
    # Number eligible sentences, never PDF section numbers. Map selections to
    # original text server-side so a model cannot rewrite amounts or sources.
    choices = {}
    groups = []
    for number, candidate in enumerate(evidence, 1):
        group = []
        for line in sentences(candidate.passage.text):
            if eligible_line(line, candidate.passage.text):
                key = 101 + len(choices)
                choices[key] = (number, line)
                group.append({"id": key, "text": line})
            else:
                group.append({"context": line})
        groups.append(group)
    if not choices:
        return escalate()
    prompt = build_prompt(question, groups)
    try:
        raw = complete(prompt)
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError):
        # On outage, quote only an identifiable deadline for a timing question.
        if facts and TIMING.search(question) and not re.search(r"refund|bank|arrival|arrive|deliver to", question, re.I):
            _, match, line = facts[0]
            return cited("excerpt", match, line)
        return escalate()

    try:
        result = json.loads(raw)
    except (ValueError, TypeError):
        return escalate()
    if not isinstance(result, dict) or result.get("escalate"):
        return escalate()
    if "choice" in result:
        key = result["choice"]
        if type(key) is not int or key not in choices:
            return escalate()
        number, sentence = choices[key]
    else:
        # Older adapters return an exact quote and a one-based passage.
        number, sentence = result.get("source"), result.get("answer")
    if type(number) is not int or not 1 <= number <= len(evidence):
        return escalate()
    match = evidence[number - 1]
    if not isinstance(sentence, str) or sentence not in sentences(match.passage.text):
        return escalate()
    if re.match(r"(?i)^(review draft|pending approval before publication)\b", sentence):
        return escalate()
    if not eligible_line(sentence, match.passage.text):
        return escalate()
    if TIMING.search(question) and facts and sentence not in {line for _, _, line in facts}:
        return escalate()
    if re.search(r"\b(refund|bank)\b", question, re.I) and not re.search(r"refund", sentence, re.I):
        return escalate()
    if re.search(r"\b(price|cost|fee|fees)\b", question, re.I) and not re.search(
        r"price|cost|fee|free|[$£€]|PKR", sentence, re.I
    ):
        return escalate()
    return cited("answer", match, sentence)
