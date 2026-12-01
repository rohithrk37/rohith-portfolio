# Rohith RK — Interactive Portfolio

A static, dependency-free portfolio site (vanilla HTML/CSS/JS, no build step)
for **Rohith RK — AI engineer · building LLM products in Python**.

Hero: *I build LLM agents, RAG pipelines and NL-to-SQL tools.*

## Files

| File | What it is |
|---|---|
| `index.html` | All sections: Hero + Data Copilot preview, Expertise, Projects + Live demos, About, Contact |
| `style.css` | Clean, minimal, dark-first theme with a working light mode, responsive layout |
| `app.js` | All interactivity — no external JS frameworks |
| `README.md` | This file |

## Rebrand note

This site was rebranded to Rohith RK (GitHub: https://github.com/rohithrk37).
The earlier version used another person's portfolio as its content; that
person's site is now only a **style reference** — no names, employers,
projects, links, contact details or metrics from it remain anywhere in this
repo. There is deliberately **no career-history section**: no employment
or degrees are claimed. Everything on the page comes from the working
showcase projects in `../projects/` and their verified results:

- **Projects:** RAG Doc Q&A (5 tests), Data Copilot (5 tests), Risk Predictor
  (Logistic Regression accuracy 0.795 / F1 0.5941, best Random Forest 0.7967 / 0.6039, vs 0.70 baseline, 3 tests — see projects/risk-predictor/metrics.json),
  Auto Email Agent (5 tests), LLM Eval Harness (faithfulness 1.0, citation
  coverage 1.0, 5 tests) — 23 tests passing, 0 failing — plus
  [basic-starter](https://github.com/rohithrk37/basic-starter), Rohith's
  first public repo.
- **Hero numbers:** 5 projects, 23 tests passing, 0 failing, 5 FastAPI
  services, 1.0 eval faithfulness — all measured from the projects.
- **Data Copilot preview:** the hero console card is an example from *our*
  Data Copilot project — top 5 customers by spend from its seeded SQLite
  database (Samuel Ortiz $6,696.36 on top), labelled as such.
- **Contact:** GitHub only — https://github.com/rohithrk37. No email, phone
  or LinkedIn are known, so none are listed.

## What's interactive

- **Theme toggle** — dark (default) / light, persisted in `localStorage`.
- **Data Copilot preview** — the hero console card: plain-English question,
  generated SQL, schema check status, and a results table with spend bars,
  from the Data Copilot project's real seeded data.
- **Hero** — animated particle-network canvas, animated metric counters.
- **Expertise cards** — click a card (GenAI and LLMs / ML and data /
  APIs, Cloud and DevOps) to highlight the matching projects.
- **Skill constellation** — click any skill (RAG, scikit-learn, FastAPI, …)
  to dim everything it doesn't connect to, across the projects.
- **Live demos** — five runnable showcase projects in `../projects/<slug>/`:
  `rag-doc-qa`, `data-copilot`, `risk-predictor`, `auto-email-agent`,
  `llm-eval-harness`.
- **Mini-RAG demo** — a real client-side TF-IDF retrieval pipeline over 8
  built-in documents about the showcase projects. It retrieves the top-3
  chunks, shows similarity scores, and composes a grounded answer with
  citations — and says so when nothing relevant is retrieved, instead of
  inventing an answer. No backend, no API key.
- **Ask about Rohith** — answers questions from the portfolio facts only
  (projects, skills, tests, GitHub). It refuses to invent jobs, degrees,
  or numbers not on the page.

## Run locally

```bash
cd site
python3 -m http.server 8000
# open http://localhost:8000
```

It also works opened directly from `file://` (no fetch calls, no modules).

## Deploy to GitHub Pages

### Option A — this folder as the repo root (simplest)

1. Create / open the repo `rohith-portfolio` under `rohithrk37`.
2. Copy the contents of this `site/` folder to the repo root (or to `docs/`).
3. Push to the default branch.
4. GitHub → repo **Settings → Pages** → Source: **Deploy from a branch** →
   Branch: `main`, Folder: `/ (root)` — or `/docs` if you used that.
5. Wait ~1 minute. Project site: `https://rohithrk37.github.io/rohith-portfolio/`.

### Option B — keep the whole `rohith-portfolio/` repo

If the repo also contains `projects/`, publish from that repo with Pages source
folder `/` and put this site at the root, or publish the `site/` folder via a
`gh-pages` branch / GitHub Action. The live URL is
`https://rohithrk37.github.io/rohith-portfolio/site/` and the root
`index.html` redirects there. Note: the demo links (`../projects/<slug>/`)
only resolve when `site/` and `projects/` sit side by side in the published tree.

## Verify

```bash
node --check app.js
python3 -m http.server 8000 --directory site &
curl -s http://localhost:8000/ | grep -E "Rohith RK|rohithrk37|Samuel Ortiz"
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8000/style.css
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8000/app.js
# and confirm no trace of the previous owner's name, employers or
# contact details remains anywhere in site/ — expect zero hits.
```
