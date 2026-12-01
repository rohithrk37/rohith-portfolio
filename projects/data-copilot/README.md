# Data Copilot — Natural Language to SQL

Ask a business question in plain English; get back the SQL, a plain-English
explanation of what it does, and the real query results from a SQLite store.

**Verified result:** 5 pytest tests passing. Top customer by spend is Samuel
Ortiz at $6,696.36 (seeded data, verified against SQLite). Python + FastAPI;
safe, production-minded execution (read-only, allowlisted).

## How it works

```
Question ──▶ Schema-aware translator (rule-based, deterministic)
              ├─ totals / top-N / grouping / filters / city lookup
              └─ optional LLM path: LLM_PROMPT_TEMPLATE (OpenAI, only if a key is set)
         ──▶ Safe executor (SELECT-only, forbidden-keyword block, forced LIMIT)
         ──▶ SQLite (60 customers, 30 products, 200 orders — seeded, seed=42)
```

```
┌──────────┐  ┌──────────────┐  ┌────────────────┐  ┌──────────┐
│ Question │─▶│ translator.py│─▶│ db.execute_safe│─▶│ SQLite   │
└──────────┘  └──────────────┘  └────────────────┘  └──────────┘
```

## Run

```bash
pip install -r requirements.txt
python db.py                                   # seed data.db (200 orders)
python cli.py "What is the total revenue?"
python cli.py "Show me the top 5 customers by spend"
uvicorn app:app --port 8002
pytest -q
```

## Example

```bash
curl -X POST http://localhost:8002/ask \
  -H 'Content-Type: application/json' \
  -d '{"question": "Sales by category"}'
# → {"sql": "SELECT p.category, SUM(...) ... GROUP BY p.category ...",
#    "explanation": "Revenue and units sold grouped by product category.",
#    "rows": [{"category": "Electronics", "units_sold": 214, ...}], ...}
```

`GET /health`, `GET /schema`. Interactive docs: http://localhost:8002/docs

Supported shapes: total revenue / total orders / total customers, top-N
customers/products, sales by category/city/segment, customers in a city,
list/show tables. Anything else falls back to a safe `LIMIT 20` list with an
honest explanation — it never invents SQL it cannot verify.

## Tests

`pytest -q` — generated revenue SQL matches a direct SQLite computation,
top-5 is correctly ordered, grouping works, `DROP`/`DELETE` are rejected,
and `/ask` returns 60 customers.
