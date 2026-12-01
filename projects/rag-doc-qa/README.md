# RAG Document Q&A

Document Q&A with retrieval-augmented generation — ask a question in plain
English and get a **grounded, cited** answer drawn only from the bundled
corpus, never invented.

**Verified result:** 5 pytest tests passing. FastAPI `/ask` returns grounded,
cited answers over the 12-doc sample corpus. This project is a runnable,
offline RAG system — retrieval, grounded synthesis, citations.

## How it works

```
Question ──▶ TF-IDF retriever (top-k chunks + cosine scores)
              ──▶ Grounded synthesis (sentences ranked by query overlap)
              ──▶ Answer + citations [{source, chunk_id, score}]
```

Architecture (text diagram):

```
┌──────────┐   ┌──────────────────┐   ┌────────────────────┐
│ 12 docs  │──▶│ Chunker (≤1200   │──▶│ TF-IDF index       │
│ data/*.md│   │ chars, overlap)  │   │ (scikit-learn)     │
└──────────┘   └──────────────────┘   └─────────┬──────────┘
                                                │ top-k
┌──────────┐   ┌──────────────────┐   ┌─────────▼──────────┐
│ FastAPI  │◀──│ /ask, /health,   │◀──│ Grounded synthesis │
│ :8001    │   │ /docs-list       │   │ + citations        │
└──────────┘   └──────────────────┘   └────────────────────┘
```

No API key, no network, no neural embeddings: TF-IDF keeps it deterministic
and offline. **LangChain-style adapter note:** the `Retriever` class exposes
the same `retrieve(query, top_k)` contract a LangChain retriever would, so
swapping in `FAISS` / `Chroma` + an LLM generator is a one-file change —
`synthesize_answer()` is the generator seam. No hard LangChain dependency is
needed to run this.

## Run

```bash
pip install -r requirements.txt
python cli.py "What is retrieval-augmented generation?"
uvicorn app:app --port 8001          # API on http://localhost:8001
pytest -q
```

## Example

```bash
curl -X POST http://localhost:8001/ask \
  -H 'Content-Type: application/json' \
  -d '{"question": "How does chunking work?", "top_k": 3}'
# → {"answer": "...", "citations": [{"source": "03-chunking-strategies.md", ...}],
#    "grounded": true, "retrieved": [...]}
```

`GET /health` → `{"status": "ok", "chunks": N}`.
Interactive docs: http://localhost:8001/docs

## Tests

`pytest -q` — retriever returns scored results, grounded answers carry
citations, gibberish questions are honestly ungrounded, and `/ask` works
end-to-end via FastAPI's TestClient.
