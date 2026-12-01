import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

from app import app
from retriever import Retriever, chunk_text, synthesize_answer

client = TestClient(app)


def test_retriever_returns_cited_results():
    r = Retriever()
    assert len(r.chunks) >= 12
    results = r.retrieve("What is retrieval-augmented generation?", top_k=3)
    assert results
    assert results[0]["score"] > 0.05
    assert "rag" in results[0]["source"].lower() or "retrieval" in results[0]["text"].lower()


def test_synthesize_is_grounded_and_cited():
    r = Retriever()
    results = r.retrieve("How does chunking work?", top_k=3)
    synth = synthesize_answer("How does chunking work?", results)
    assert synth["grounded"] is True
    assert synth["citations"], "grounded answer must carry citations"
    assert synth["answer"]


def test_unknown_question_is_not_grounded():
    r = Retriever()
    results = r.retrieve("zzqx jwobble flibberty gibberish", top_k=3)
    synth = synthesize_answer("zzqx jwobble flibberty gibberish", results)
    assert synth["grounded"] is False


def test_chunking_respects_boundaries():
    chunks = chunk_text("Sentence one. " * 200)
    assert chunks and all(len(c) <= 1400 for c in chunks)


def test_health_and_ask_endpoints():
    assert client.get("/health").json()["status"] == "ok"
    resp = client.post("/ask", json={"question": "What is FastAPI used for?"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["grounded"] is True
    assert body["citations"]
    assert body["answer"]
