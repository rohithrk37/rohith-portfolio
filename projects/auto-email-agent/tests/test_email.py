import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

from agent import classify_intent, draft, redact_pii
from app import app

client = TestClient(app)


def test_classify_intents():
    assert classify_intent("Just following up on the proposal") == "follow-up"
    assert classify_intent("Reminder: invoice is due Friday") == "reminder"
    assert classify_intent("Thank you so much for your help") == "thank-you"
    assert classify_intent("I'd love to introduce our team") == "outreach"


def test_redaction_removes_email_and_phone():
    text = "Contact Maya at maya@example.com or +1 555-123-4567."
    redacted, found = redact_pii(text)
    assert "maya@example.com" not in redacted and "[EMAIL]" in redacted
    assert "555-123-4567" not in redacted and "[PHONE]" in redacted
    assert len(found) == 2


def test_redaction_with_names():
    redacted, found = redact_pii("Hi Maya Chen, please call.", names=["Maya Chen"])
    assert "Maya Chen" not in redacted and "[NAME]" in redacted


def test_tone_changes_draft():
    formal = draft("follow up about the proposal", tone="formal", name="Maya")
    concise = draft("follow up about the proposal", tone="concise", name="Maya")
    assert formal["intent"] == "follow-up"
    assert "Dear Maya" in formal["body"]
    assert len(concise["body"]) < len(formal["body"])
    assert concise["body"].startswith("Hi Maya")


def test_draft_endpoint():
    resp = client.post("/draft", json={"prompt": "reminder about the deadline",
                                       "tone": "formal", "name": "Alex"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["intent"] == "reminder"
    assert "Dear Alex" in body["body"]
    r = client.post("/redact", json={"text": "Email me at a@b.com"})
    assert "[EMAIL]" in r.json()["redacted"]
