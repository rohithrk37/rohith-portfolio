"""CLI demo: python cli.py "follow up with Maya about the proposal" --tone formal"""
import argparse

from agent import draft, redact_pii

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("prompt", nargs="?", default="follow up with the team about the proposal")
    p.add_argument("--tone", default="friendly", choices=["formal", "friendly", "concise"])
    p.add_argument("--name", default="Maya")
    p.add_argument("--redact", default="")
    a = p.parse_args()
    if a.redact:
        text, found = redact_pii(a.redact)
        print(f"Redacted: {text}\nFound: {found}")
    else:
        d = draft(a.prompt, tone=a.tone, name=a.name)
        print(f"Intent: {d['intent']} | Tone: {d['tone']}\nSubject: {d['subject']}\n\n{d['body']}")
