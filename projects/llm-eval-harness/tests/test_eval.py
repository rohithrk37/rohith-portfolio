import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from evaluator import citation_coverage, evaluate_case, faithfulness, relevance, run_suite


def _answer_fn(question):
    return {"answer": "Retrieval-augmented generation combines a retriever with a language model. [1]",
            "citations": [{"source": "01-retrieval-augmented-generation.md"}],
            "grounded": True,
            "context": "Retrieval-augmented generation combines a retriever with a large language model."}


def test_faithfulness_supported_vs_unsupported():
    ctx = "Retrieval-augmented generation combines a retriever with a language model."
    assert faithfulness("Retrieval-augmented generation combines a retriever with a language model.", ctx) == 1.0
    assert faithfulness("The moon is made of cheese and dragons fly.", ctx) == 0.0


def test_relevance():
    assert relevance("What is RAG?", "RAG is retrieval-augmented generation.") > 0
    assert relevance("What is RAG?", "The moon is made of cheese.") == 0.0


def test_citation_coverage():
    assert citation_coverage("Some claim. [1]", [{"source": "x"}]) == 1.0
    assert citation_coverage("Some claim.", []) == 0.0


def test_evaluate_case_shape():
    r = evaluate_case({"id": "t1", "question": "What is RAG?"}, _answer_fn)
    assert r["faithfulness"] == 1.0
    assert r["grounded"] is True
    assert r["latency_ms"] >= 0
    assert set(r) >= {"faithfulness", "relevance", "citation_coverage", "latency_ms"}


def test_run_suite_summary():
    cases = [{"id": "t1", "question": "What is RAG?"},
             {"id": "t2", "question": "What is chunking?"}]
    report = run_suite(cases, _answer_fn)
    assert report["summary"]["n_cases"] == 2
    assert 0.0 <= report["summary"]["avg_faithfulness"] <= 1.0
    assert len(report["results"]) == 2
