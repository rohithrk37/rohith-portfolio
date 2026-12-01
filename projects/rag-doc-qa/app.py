"""FastAPI service for RAG Document Q&A."""
from __future__ import annotations

from fastapi import FastAPI
from pydantic import BaseModel, Field

from retriever import Retriever, synthesize_answer

app = FastAPI(title="RAG Doc Q&A", version="1.0.0")
_retriever = Retriever()


class AskRequest(BaseModel):
    question: str = Field(..., min_length=3)
    top_k: int = Field(3, ge=1, le=10)


@app.get("/health")
def health():
    return {"status": "ok", "chunks": len(_retriever.chunks)}


@app.get("/docs-list")
def docs_list():
    seen = {}
    for c in _retriever.chunks:
        seen.setdefault(c["source"], c["title"])
    return {"documents": [{"source": s, "title": t} for s, t in seen.items()]}


@app.post("/ask")
def ask(req: AskRequest):
    results = _retriever.retrieve(req.question, top_k=req.top_k)
    synth = synthesize_answer(req.question, results)
    return {"question": req.question, "answer": synth["answer"],
            "citations": synth["citations"], "grounded": synth["grounded"],
            "retrieved": results}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
