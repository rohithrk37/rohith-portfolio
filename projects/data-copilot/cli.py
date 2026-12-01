"""CLI demo: python cli.py "What is the total revenue?" (run from data-copilot/)"""
import sys

from db import DB_PATH, execute_safe, seed
from translator import translate

if __name__ == "__main__":
    if not DB_PATH.exists():
        seed()
    question = " ".join(sys.argv[1:]) or "What is the total revenue?"
    t = translate(question)
    result = execute_safe(t["sql"])
    print(f"Q: {question}\nSQL: {t['sql']}\nWhy: {t['explanation']} ({t['mode']})")
    print(f"Rows: {result['row_count']}  Columns: {result['columns']}")
    for row in result["rows"][:5]:
        print(" ", row)
