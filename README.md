# Rohith RK — Portfolio & Showcase Projects

Interactive portfolio for Rohith RK (GitHub: https://github.com/rohithrk37) — AI engineer building LLM products in Python.

## Live site

After GitHub Pages is enabled on this repo (Settings → Pages → Deploy from branch `main`, folder `/ (root)`), the portfolio lives at:

- `https://rohithrk37.github.io/rohith-portfolio/site/`

The root `index.html` redirects there. The site links to the showcase projects under `projects/`, so keep the `site/` + `projects/` layout intact.

## What's in here

- `site/` — static portfolio site (vanilla HTML/CSS/JS, no build step). Working in-browser mini-RAG demo, skill filter, ask-about-Rohith box, dark/light toggle.
- `projects/rag-doc-qa/` — Document Q&A with RAG (FastAPI + TF-IDF retrieval, cited answers, 5 tests)
- `projects/data-copilot/` — Natural language to SQL copilot (seeded SQLite, read-only execution, 5 tests)
- `projects/risk-predictor/` — Portfolio risk prediction (scikit-learn, Logistic Regression accuracy 0.7817 / F1 0.5911 vs 0.70 baseline, FastAPI `/predict`, 3 tests)
- `projects/auto-email-agent/` — Email drafting agent with tone controls and PII redaction (5 tests)
- `projects/llm-eval-harness/` — LLM/RAG evaluation harness (faithfulness 1.0, citation coverage 1.0, 5 tests)
- `.github/workflows/ci.yml` — pytest for all 5 projects on Python 3.11

Total: 23 pytest tests passing, 0 failing.

## Run the projects

Each project has its own README with run instructions. Quick start:

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r projects/rag-doc-qa/requirements.txt
cd projects/rag-doc-qa && pytest -q
```

## Notes

- `projects/risk-predictor/model.joblib` (12 MB) and `projects/data-copilot/data.db` are generated artifacts, excluded from version control — regenerate with `train.py` / the seed script in each project.
- Every number on the site is measured from the working projects in this repo. No employment history, degrees or contact details are claimed — find Rohith on GitHub: https://github.com/rohithrk37
- The site's design was inspired by a public portfolio used as a style reference only; the projects, code and results here are Rohith's own.
