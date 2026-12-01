# LLM Evaluation Harness

A framework to evaluate RAG answers — **faithfulness** (is every claim
supported by the retrieved context?), **relevance** (does the answer address
the question?), **citation coverage**, and **latency** — with a test-suite
runner that writes a JSON report.

**Verified result:** 5 pytest tests passing. Run against the real RAG
retriever it reported average faithfulness **1.0**, relevance **0.59**,
citation coverage **1.0** and latency ~1.2 ms — rigorous, measurement-first
ML practice: improvements you can show, not just claim.

## How it works

```
Question set (5 RAG cases)
  ──▶ answer_fn() — here, the real rag-doc-qa retriever + synthesiser
  ──▶ per-case metrics: faithfulness, relevance, citation coverage, latency
  ──▶ summary (averages) + per-case rows → report.json
```

Optional OpenAI judge (`evaluator.judge_with_openai`) scores a case with a
real LLM — only when `OPENAI_API_KEY` is set; local heuristics are always
the default, so the harness runs with **no API key**.

## Run

```bash
pip install -r requirements.txt
python run_eval.py --out report.json
pytest -q
```

## Example report (`report.json`)

```json
{
  "summary": {
    "n_cases": 5,
    "avg_faithfulness": 1.0,
    "avg_relevance": 0.59,
    "avg_citation_coverage": 1.0,
    "avg_latency_ms": 1.16,
    "grounded_share": 1.0
  },
  "results": [ {"id": "rag-01", "faithfulness": 1.0, "relevance": 0.8, ...} ]
}
```

(Real output from `python run_eval.py` on this corpus — re-run it to confirm;
see the committed `report.json`.)

## Tests

`pytest -q` — faithfulness is 1.0 for a supported sentence and 0.0 for an
unsupported one, relevance separates on-topic from off-topic answers,
citation coverage requires citations, and the suite runner produces a
well-formed summary.
