# Showcase Projects — Rohith RK

Five real, runnable projects. Each is self-contained (its own `README.md`,
`requirements.txt`, `Dockerfile`, tests and demo) — with the verified result
for each project listed below. Total: 23 pytest tests passing, 0 failing.

| # | Project | What it does | Stack | Verified result |
|---|---------|--------------|-------|-----------------|
| 1 | [rag-doc-qa](rag-doc-qa/) | Document Q&A with RAG: grounded, cited answers over 12 docs | FastAPI, scikit-learn TF-IDF | 5 tests passing |
| 2 | [data-copilot](data-copilot/) | Natural language → SQL, safely executed on a seeded SQLite DB | FastAPI, SQLite | 5 tests passing; top customer Noah Brown $11,512.40 |
| 3 | [risk-predictor](risk-predictor/) | Portfolio risk prediction, pipeline vs baseline, `/predict` API | scikit-learn, pandas, joblib, FastAPI | 3 tests passing; accuracy 0.7817 / F1 0.5911 vs 0.70 baseline |
| 4 | [auto-email-agent](auto-email-agent/) | Intent classification, tone-controlled drafts, PII redaction | FastAPI, Python | 5 tests passing |
| 5 | [llm-eval-harness](llm-eval-harness/) | Evaluate RAG answers: faithfulness, relevance, citations, latency | Python (no API key needed) | 5 tests passing; faithfulness 1.0, citation coverage 1.0 |

## Quick start (any project)

```bash
cd <project>
pip install -r requirements.txt
pytest -q            # run its tests
# then follow the project's README for its CLI / API
```

## Ports

| Project | Port |
|---------|------|
| rag-doc-qa | 8001 |
| data-copilot | 8002 |
| risk-predictor | 8003 |
| auto-email-agent | 8004 |
| llm-eval-harness | CLI only (evaluates rag-doc-qa) |

CI runs every project's tests on push — see `../.github/workflows/ci.yml`.
No API keys are required for any project; the two optional LLM paths
(data-copilot's prompt template, the eval harness's OpenAI judge) are
clearly marked optional.
