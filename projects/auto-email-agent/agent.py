"""AI email drafting agent: intent classification, tone-controlled drafts,
PII redaction. Rule-based + template-driven — deterministic, no API key.
"""
from __future__ import annotations

import re

INTENTS = {
    "outreach": ["introduc", "connect", "reach out", "opportunit", "partner",
                 "collaborat", "hello", "hi there"],
    "follow-up": ["follow up", "following up", "checking in", "any update",
                  "did you get", "just wanted to"],
    "reminder": ["reminder", "due", "deadline", "don't forget", "overdue",
                 "payment", "invoice"],
    "thank-you": ["thank", "appreciat", "grateful"],
}

TEMPLATES = {
    "outreach": {
        "formal": "Dear {name},\n\nI am writing to introduce myself and explore a potential collaboration on {topic}. I believe our work in this area could be mutually beneficial, and I would welcome a brief call at your convenience.\n\nKind regards,\n{sender}",
        "friendly": "Hi {name},\n\nHope you're doing well! I wanted to reach out about {topic} — I think there's a great opportunity for us to work together. Would you be up for a quick chat sometime this week?\n\nBest,\n{sender}",
        "concise": "Hi {name} — reaching out about {topic}. Keen to collaborate; free for a 15-min call this week?\n\n{sender}",
    },
    "follow-up": {
        "formal": "Dear {name},\n\nI am following up on my previous message regarding {topic}. I would appreciate any update when you have a moment.\n\nKind regards,\n{sender}",
        "friendly": "Hi {name},\n\nJust checking in on {topic} — any update on your side? Happy to help if there's anything blocking things.\n\nBest,\n{sender}",
        "concise": "Hi {name} — quick follow-up on {topic}. Any update?\n\n{sender}",
    },
    "reminder": {
        "formal": "Dear {name},\n\nThis is a reminder regarding {topic}, which is due shortly. Please let me know if you need any assistance completing it.\n\nKind regards,\n{sender}",
        "friendly": "Hi {name},\n\nFriendly reminder about {topic} — it's coming up soon. Let me know if you need a hand!\n\nBest,\n{sender}",
        "concise": "Hi {name} — reminder: {topic} is due soon.\n\n{sender}",
    },
    "thank-you": {
        "formal": "Dear {name},\n\nThank you for your time and support on {topic}. I truly appreciate it and look forward to working together again.\n\nKind regards,\n{sender}",
        "friendly": "Hi {name},\n\nJust wanted to say thanks for everything on {topic} — really appreciate it!\n\nBest,\n{sender}",
        "concise": "Hi {name} — thanks so much for {topic}!\n\n{sender}",
    },
}


def classify_intent(text: str) -> str:
    t = text.lower()
    best, best_score = "outreach", 0
    for intent, keywords in INTENTS.items():
        score = sum(1 for k in keywords if k in t)
        if score > best_score:
            best, best_score = intent, score
    return best


EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
PHONE_RE = re.compile(r"\+?\d[\d\s().-]{7,}\d")
# Simple name redaction: capitalised First Last pairs.
NAME_RE = re.compile(r"\b[A-Z][a-z]+ [A-Z][a-z]+\b")


def redact_pii(text: str, names: list[str] | None = None) -> tuple[str, list[str]]:
    """Redact emails, phone numbers and (optionally) named people.
    Returns (redacted_text, list_of_what_was_found)."""
    found = []
    def _sub(pattern, label, s):
        hits = pattern.findall(s)
        if hits:
            found.extend(f"{label}: {h}" for h in hits)
        return pattern.sub(f"[{label}]", s)
    out = _sub(EMAIL_RE, "EMAIL", text)
    out = _sub(PHONE_RE, "PHONE", out)
    if names:
        for n in names:
            if n in out:
                found.append(f"NAME: {n}")
                out = out.replace(n, "[NAME]")
    else:
        # Only redact obvious name pairs outside a greeting line is risky;
        # redact pairs that appear after 'Dear'/'Hi' handled by caller via names.
        pass
    return out, found


def draft(prompt: str, tone: str = "friendly", name: str = "there",
          topic: str | None = None, sender: str = "Rohith RK") -> dict:
    intent = classify_intent(prompt)
    tone = tone if tone in ("formal", "friendly", "concise") else "friendly"
    topic = topic or (prompt.strip().rstrip(".")[:60] or "our project")
    body = TEMPLATES[intent][tone].format(name=name, topic=topic, sender=sender)
    return {"intent": intent, "tone": tone, "subject": f"{intent.replace('-', ' ').title()}: {topic[:50]}",
            "body": body}
