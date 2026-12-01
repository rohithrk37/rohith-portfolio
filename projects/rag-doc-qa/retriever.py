"""TF-IDF retriever for RAG Doc Q&A.

Runs fully offline: no API key, no neural embeddings. The same top-k
interface can be swapped for a LangChain vector store later (see README).
"""
from __future__ import annotations

import re
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

DATA_DIR = Path(__file__).parent / "data"
MIN_SCORE = 0.05


def chunk_text(text: str, max_chars: int = 1200, overlap: int = 150) -> list[str]:
    """Split on sentence boundaries (paragraphs first), with a small overlap.

    Long single paragraphs are split sentence-by-sentence, and any single
    sentence longer than max_chars is hard-split, so no chunk ever exceeds
    max_chars + overlap.
    """
    sentences = []
    for para in (p.strip() for p in text.split("\n") if p.strip()):
        sentences.extend(s.strip() for s in re.split(r"(?<=[.!?])\s+", para) if s.strip())
    chunks, current = [], ""
    for sent in sentences:
        # hard-split an over-long sentence
        pieces = [sent[i:i + max_chars] for i in range(0, len(sent), max_chars)] or [sent]
        for piece in pieces:
            if len(current) + len(piece) + 1 <= max_chars:
                current = f"{current} {piece}".strip()
            else:
                if current:
                    chunks.append(current)
                current = (current[-overlap:] + " " + piece).strip() if current else piece
    if current:
        chunks.append(current)
    return chunks or [text]


def load_corpus(data_dir: Path = DATA_DIR) -> list[dict]:
    chunks = []
    for path in sorted(data_dir.glob("*.md")):
        text = path.read_text(encoding="utf-8")
        lines = text.splitlines()
        title = lines[0].lstrip("# ").strip() if lines else path.stem
        body = "\n".join(lines[1:]) if lines and lines[0].startswith("#") else text
        for i, chunk in enumerate(chunk_text(body)):
            chunks.append({"source": path.name, "title": title,
                           "chunk_id": i, "text": chunk})
    return chunks


class Retriever:
    def __init__(self, data_dir: Path = DATA_DIR):
        self.chunks = load_corpus(data_dir)
        if not self.chunks:
            raise ValueError(f"No documents found in {data_dir}")
        self.vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        self.matrix = self.vectorizer.fit_transform([c["text"] for c in self.chunks])

    def retrieve(self, query: str, top_k: int = 3) -> list[dict]:
        if not query.strip():
            return []
        q = self.vectorizer.transform([query])
        scores = cosine_similarity(q, self.matrix)[0]
        ranked = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)
        out = []
        for i in ranked[:top_k]:
            if scores[i] < MIN_SCORE:
                continue
            out.append({**self.chunks[i], "score": round(float(scores[i]), 4)})
        return out


def synthesize_answer(query: str, results: list[dict]) -> dict:
    """Grounded synthesis: answer only from retrieved chunks, with citations."""
    if not results:
        return {"answer": "I don't know based on the provided documents.",
                "citations": [], "grounded": False}
    # Pick the most relevant sentences from the retrieved chunks.
    sentences = []
    for r in results:
        for s in re.split(r"(?<=[.!?])\s+", r["text"]):
            if len(s) > 40:
                sentences.append((r, s.strip()))
    # Rank sentences by word overlap with the query.
    qwords = set(re.findall(r"[a-z]{3,}", query.lower()))
    ranked = sorted(sentences,
                     key=lambda rs: len(qwords & set(re.findall(r"[a-z]{3,}", rs[1].lower()))),
                     reverse=True)
    chosen = ranked[:3]
    answer = " ".join(s for _, s in chosen)
    citations = [{"source": r["source"], "title": r["title"],
                  "chunk_id": r["chunk_id"], "score": r["score"]} for r, _ in chosen]
    # de-duplicate citations, keep order
    seen, uniq = set(), []
    for c in citations:
        key = (c["source"], c["chunk_id"])
        if key not in seen:
            seen.add(key); uniq.append(c)
    return {"answer": answer, "citations": uniq, "grounded": True}
