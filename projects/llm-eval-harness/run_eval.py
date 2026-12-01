"""CLI runner: python run_eval.py [--out report.json]

Evaluates the RAG Doc Q&A project (../rag-doc-qa) with the local harness,
so the report measures a real system, not a stub.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "rag-doc-qa"))

from evaluator import run_suite  # noqa: E402
from retriever import Retriever, synthesize_answer  # noqa: E402

CASES = [
    {"id": "rag-01", "question": "What is retrieval-augmented generation?"},
    {"id": "rag-02", "question": "How does chunking work in RAG?"},
    {"id": "rag-03", "question": "What is FastAPI used for in ML services?"},
    {"id": "rag-04", "question": "How do you evaluate a RAG system?"},
    {"id": "rag-05", "question": "What is Docker used for in deployment?"},
]


def make_answer_fn():
    retriever = Retriever()

    def answer_fn(question: str) -> dict:
        results = retriever.retrieve(question, top_k=3)
        synth = synthesize_answer(question, results)
        return {"answer": synth["answer"], "citations": synth["citations"],
                "grounded": synth["grounded"],
                "context": " ".join(r["text"] for r in results),
                "retrieved": results}
    return answer_fn


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out", default="report.json")
    a = p.parse_args()
    report = run_suite(CASES, make_answer_fn())
    Path(a.out).write_text(json.dumps(report, indent=2))
    print(json.dumps(report["summary"], indent=2))
    print(f"\nWrote {a.out} ({report['summary']['n_cases']} cases)")
    return report


if __name__ == "__main__":
    main()
