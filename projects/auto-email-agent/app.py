"""FastAPI service for the email drafting agent."""
from __future__ import annotations

from fastapi import FastAPI
from pydantic import BaseModel, Field

from agent import classify_intent, draft, redact_pii

app = FastAPI(title="Auto Email Agent", version="1.0.0")


class DraftRequest(BaseModel):
    prompt: str = Field(..., min_length=3)
    tone: str = "friendly"
    name: str = "there"
    topic: str | None = None
    sender: str = "Rohith RK"


class RedactRequest(BaseModel):
    text: str
    names: list[str] | None = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/classify")
def classify(req: DraftRequest):
    return {"intent": classify_intent(req.prompt)}


@app.post("/draft")
def make_draft(req: DraftRequest):
    return draft(req.prompt, tone=req.tone, name=req.name,
                 topic=req.topic, sender=req.sender)


@app.post("/redact")
def redact(req: RedactRequest):
    text, found = redact_pii(req.text, names=req.names)
    return {"redacted": text, "redacted_items": found}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8004)
