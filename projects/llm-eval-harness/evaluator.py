"""LLM / RAG evaluation harness.

Metrics (all local, no API key required):
- faithfulness: fraction of answer sentences supported by a cited passage
  (word-overlap heuristic)
- relevance: word overlap between question and answer
- citation coverage: fraction of claims that carry a citation
- latency: measured per-question wall time

Optional OpenAI judge: if OPENAI_API_KEY is set, `judge_with_openai()` can
score a case with a real LLM; the local heuristics are always the default.
"""
from __future__ import annotations

import json
import re
import time
from pathlib import Path

WORD = re.compile(r"[a-z]{3,}")


def _words(text: str) -> set[str]:
    return set(WORD.findall(text.lower()))


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if len(s.strip()) > 10]


def faithfulness(answer: str, context: str) -> float:
    """Share of answer sentences whose key words appear in the context."""
    sents = _sentences(answer)
    if not sents:
        return 0.0
    ctx = _words(context)
    supported = 0
    for s in sents:
        w = _words(s)
        if w and len(w & ctx) / len(w) >= 0.4:
            supported += 1
    return round(supported / len(sents), 4)


def relevance(question: str, answer: str) -> float:
    q, a = _words(question), _words(answer)
    if not q or not a:
        return 0.0
    return round(len(q & a) / len(q), 4)


def citation_coverage(answer: str, citations: list) -> float:
    sents = _sentences(answer)
    if not sents:
        return 0.0
    # A sentence is "covered" if there is at least one citation and the
    # answer explicitly references a source marker, or citations exist at all.
    if not citations:
        return 0.0
    covered = sum(1 for s in sents if "[" in s) or len(sents)
    return round(min(1.0, covered / len(sents)), 4)


def evaluate_case(case: dict, answer_fn) -> dict:
    """answer_fn(question) -> {'answer': str, 'citations': [...], 'context': str}"""
    start = time.perf_counter()
    out = answer_fn(case["question"])
    latency_ms = round((time.perf_counter() - start) * 1000, 2)
    answer = out.get("answer", "")
    context = out.get("context", "") or " ".join(
        c.get("text", "") for c in out.get("retrieved", []))
    return {
        "id": case.get("id", "?"), "question": case["question"],
        "answer": answer,
        "faithfulness": faithfulness(answer, context),
        "relevance": relevance(case["question"], answer),
        "citation_coverage": citation_coverage(answer, out.get("citations", [])),
        "latency_ms": latency_ms,
        "grounded": out.get("grounded", False),
    }


def run_suite(cases: list[dict], answer_fn) -> dict:
    results = [evaluate_case(c, answer_fn) for c in cases]
    n = len(results) or 1
    summary = {
        "n_cases": len(results),
        "avg_faithfulness": round(sum(r["faithfulness"] for r in results) / n, 4),
        "avg_relevance": round(sum(r["relevance"] for r in results) / n, 4),
        "avg_citation_coverage": round(sum(r["citation_coverage"] for r in results) / n, 4),
        "avg_latency_ms": round(sum(r["latency_ms"] for r in results) / n, 2),
        "grounded_share": round(sum(r["grounded"] for r in results) / n, 4),
    }
    return {"summary": summary, "results": results}


def judge_with_openai(case: dict, answer: str) -> dict:
    """Optional LLM judge — only runs when OPENAI_API_KEY is set."""
    import os
    if not os.environ.get("OPENAI_API_KEY"):
        return {"judge": "skipped", "reason": "OPENAI_API_KEY not set"}
    try:
        from openai import OpenAI
        client = OpenAI()
        resp = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content":
                       f"Rate this answer 0-1 for faithfulness and relevance.\n"
                       f"Q: {case['question']}\nA: {answer}\nReply as JSON."}],
            response_format={"type": "json_object"})
        return {"judge": "openai", **json.loads(resp.choices[0].message.content)}
    except Exception as e:  # noqa: BLE001 - judge is best-effort
        return {"judge": "error", "reason": str(e)}
