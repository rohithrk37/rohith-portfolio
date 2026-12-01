# Auto Email Agent

An AI email drafting agent: classify the intent of a request
(outreach / follow-up / reminder / thank-you), draft a tone-controlled email
(formal / friendly / concise), and redact PII (emails, phones, names) before
anything is sent or logged.

**Verified result:** 5 pytest tests passing. LLM / agent-style automation with
Python + FastAPI; safe handling of sensitive data (PII redaction); drafts are
template-driven and deterministic, so nothing is invented.

## How it works

```
Prompt ──▶ Intent classifier (keyword scoring)
       ──▶ Template draft (intent × tone) ──▶ {subject, body}
Text   ──▶ PII redactor (email / phone regex + named-person list)
```

## Run

```bash
pip install -r requirements.txt
python cli.py "follow up with Maya about the proposal" --tone formal
python cli.py --redact "Contact me at maya@example.com or +1 555-123-4567"
uvicorn app:app --port 8004
pytest -q
```

## Example

```bash
curl -X POST http://localhost:8004/draft \
  -H 'Content-Type: application/json' \
  -d '{"prompt": "reminder about the deadline", "tone": "formal", "name": "Alex"}'
# → {"intent": "reminder", "tone": "formal", "subject": "Reminder: ...",
#    "body": "Dear Alex,\n\nThis is a reminder regarding ..."}

curl -X POST http://localhost:8004/redact \
  -H 'Content-Type: application/json' \
  -d '{"text": "Email me at a@b.com", "names": ["Maya Chen"]}'
# → {"redacted": "Email me at [EMAIL]", "redacted_items": ["EMAIL: a@b.com"]}
```

Endpoints: `GET /health`, `POST /classify`, `POST /draft`, `POST /redact`.
Interactive docs: http://localhost:8004/docs

## Tests

`pytest -q` — all four intents classify correctly, redaction removes emails,
phones and named people, formal drafts are longer than concise ones, and the
`/draft` + `/redact` endpoints work end-to-end.
