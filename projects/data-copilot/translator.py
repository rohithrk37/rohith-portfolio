"""Natural-language → SQL translator.

Deterministic, schema-aware, rule-based parser for the common query shapes
(totals, top-N, filters, grouping) — no API key needed. An optional OpenAI
prompt template is provided for harder queries; it is never required to run.
"""
from __future__ import annotations

import re

SCHEMA = {
    "customers": ["id", "name", "email", "city", "segment"],
    "products": ["id", "name", "category", "price"],
    "orders": ["id", "customer_id", "product_id", "quantity", "order_date", "status"],
}
TABLES = list(SCHEMA)

# LLM-ready prompt template (optional: only used when OPENAI_API_KEY is set,
# see llm.py). Kept as a string so the rule-based path has zero dependencies.
LLM_PROMPT_TEMPLATE = """You are a SQL assistant. Schema:
{DDL}
Rules: SELECT-only, one statement, always add LIMIT 100 unless the query
asks for a total. Return SQL only, no explanation.
Question: {question}
SQL:"""


def _find_table(q: str) -> str:
    for t in ("orders", "customers", "products"):
        if t in q or t.rstrip("s") in q:
            return t
    return "orders"


def _top_n(q: str) -> int | None:
    m = re.search(r"top\s+(\d+)", q)
    return int(m.group(1)) if m else None


def _city(q: str) -> str | None:
    for city in ("austin", "dallas", "houston", "seattle", "denver", "miami"):
        if city in q:
            return city.title()
    return None


def translate(question: str) -> dict:
    """Return {'sql': ..., 'explanation': ..., 'mode': 'rule-based'}."""
    q = question.lower().strip()
    table = _find_table(q)
    n = _top_n(q)
    city = _city(q)

    # --- grouping (checked before totals: "revenue by category" is a
    # grouping query, not a total) -----------------------------------------
    if "by category" in q:
        sql = ("SELECT p.category, SUM(o.quantity) AS units_sold, "
               "SUM(p.price * o.quantity) AS revenue FROM orders o "
               "JOIN products p ON p.id = o.product_id "
               "GROUP BY p.category ORDER BY revenue DESC")
        return _done(sql, "Revenue and units sold grouped by product category.", q)
    if "by city" in q or "per city" in q:
        sql = ("SELECT c.city, COUNT(*) AS orders FROM orders o "
               "JOIN customers c ON c.id = o.customer_id "
               "GROUP BY c.city ORDER BY orders DESC")
        return _done(sql, "Order count grouped by customer city.", q)
    if "by segment" in q:
        sql = ("SELECT c.segment, COUNT(*) AS customers FROM customers c "
               "GROUP BY c.segment")
        return _done(sql, "Customer count grouped by segment.", q)

    # --- totals / revenue -------------------------------------------------
    if any(w in q for w in ("total revenue", "total sales", "revenue", "how much")):
        sql = ("SELECT SUM(p.price * o.quantity) AS total_revenue FROM orders o "
               "JOIN products p ON p.id = o.product_id")
        expl = "Sums price × quantity over all orders (revenue)."
        return _done(sql, expl, q)
    if "total orders" in q or ("how many orders" in q):
        sql = "SELECT COUNT(*) AS total_orders FROM orders"
        return _done(sql, "Counts all rows in orders.", q)
    if "total customers" in q or "how many customers" in q:
        sql = "SELECT COUNT(*) AS total_customers FROM customers"
        return _done(sql, "Counts all rows in customers.", q)

    # --- top N ------------------------------------------------------------
    if n and ("customer" in q or "buyer" in q):
        sql = ("SELECT c.name, SUM(p.price * o.quantity) AS total_spent FROM orders o "
               "JOIN customers c ON c.id = o.customer_id "
               "JOIN products p ON p.id = o.product_id "
               "GROUP BY c.name ORDER BY total_spent DESC LIMIT %d" % n)
        return _done(sql, f"Top {n} customers by total spend.", q)
    if n and "product" in q:
        sql = ("SELECT p.name, SUM(o.quantity) AS units_sold FROM orders o "
               "JOIN products p ON p.id = o.product_id "
               "GROUP BY p.name ORDER BY units_sold DESC LIMIT %d" % n)
        return _done(sql, f"Top {n} products by units sold.", q)

    # --- filtered list ----------------------------------------------------
    if city:
        sql = ("SELECT c.name, c.email, c.city FROM customers c "
               f"WHERE c.city = '{city}' LIMIT 100")
        return _done(sql, f"Customers in {city}.", q)
    if "list" in q or "show" in q or "all" in q:
        cols = ", ".join(SCHEMA[table][:4])
        sql = f"SELECT {cols} FROM {table} LIMIT 100"
        return _done(sql, f"First 100 rows of {table}.", q)

    # --- fallback: safe generic list of the detected table ----------------
    sql = f"SELECT * FROM {table} LIMIT 20"
    return _done(sql, f"Could not parse precisely; showing first 20 rows of {table}.", q)


def _done(sql: str, explanation: str, q: str) -> dict:
    return {"sql": sql, "explanation": explanation, "mode": "rule-based",
            "question": q}
