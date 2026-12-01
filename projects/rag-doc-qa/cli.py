"""CLI demo: python -m cli "What is RAG?\"  (run from rag-doc-qa/)"""
import sys

from retriever import Retriever, synthesize_answer

if __name__ == "__main__":
    question = " ".join(sys.argv[1:]) or "What is retrieval-augmented generation?"
    r = Retriever()
    results = r.retrieve(question, top_k=3)
    synth = synthesize_answer(question, results)
    print(f"Q: {question}\n\nA: {synth['answer']}\n")
    for c in synth["citations"]:
        print(f"  [{c['source']}#{c['chunk_id']}] {c['title']} (score {c['score']})")
    print(f"\nGrounded: {synth['grounded']} | chunks indexed: {len(r.chunks)}")
