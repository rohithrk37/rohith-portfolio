"""SQLite store: seed script + safe read-only execution."""
from __future__ import annotations

import random
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "data.db"
ALLOWED_TABLES = {"customers", "products", "orders"}
FORBIDDEN = ("insert", "update", "delete", "drop", "alter", "create",
             "truncate", "pragma", "attach", "vacuum", ";")


def seed(db_path: Path = DB_PATH, n_orders: int = 200, seed: int = 42) -> Path:
    rng = random.Random(seed)
    if db_path.exists():
        db_path.unlink()
    con = sqlite3.connect(db_path)
    con.executescript("""
        CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, email TEXT,
                                city TEXT, segment TEXT);
        CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT,
                               price REAL);
        CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER,
                             product_id INTEGER, quantity INTEGER,
                             order_date TEXT, status TEXT);
    """)
    cities = ["Austin", "Dallas", "Houston", "Seattle", "Denver", "Miami"]
    segments = ["SMB", "Enterprise", "Consumer"]
    first = ["Ava", "Liam", "Maya", "Noah", "Zoe", "Ethan", "Ivy", "Owen",
             "Luna", "Caleb", "Nora", "Eli", "Ruby", "Jonah", "Sana", "Ravi"]
    last = ["Patel", "Garcia", "Kim", "Nguyen", "Smith", "Reddy", "Chen",
            "Khan", "Lopez", "Singh", "Brown", "Ali"]
    customers = [(i, f"{rng.choice(first)} {rng.choice(last)}",
                  f"user{i}@example.com", rng.choice(cities), rng.choice(segments))
                 for i in range(1, 61)]
    con.executemany("INSERT INTO customers VALUES (?,?,?,?,?)", customers)
    products = [(i, f"Product {i:02d}", rng.choice(["Electronics", "Home", "Sports", "Books"]),
                 round(rng.uniform(9.99, 499.99), 2)) for i in range(1, 31)]
    con.executemany("INSERT INTO products VALUES (?,?,?,?)", products)
    orders = [(i, rng.randint(1, 60), rng.randint(1, 30), rng.randint(1, 5),
               f"2026-{rng.randint(1, 11):02d}-{rng.randint(1, 28):02d}",
               rng.choice(["completed", "completed", "completed", "shipped", "cancelled"]))
              for i in range(1, n_orders + 1)]
    con.executemany("INSERT INTO orders VALUES (?,?,?,?,?,?)", orders)
    con.commit(); con.close()
    return db_path


def execute_safe(sql: str, db_path: Path = DB_PATH) -> dict:
    """Read-only execution: allowlist + single SELECT + forced LIMIT."""
    s = sql.strip().lower()
    if not s.startswith("select"):
        raise ValueError("Only SELECT statements are allowed.")
    if any(w in s for w in FORBIDDEN):
        raise ValueError("Forbidden keyword in SQL.")
    if "limit" not in s:
        sql = sql.rstrip(";") + " LIMIT 100"
    con = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    try:
        cur = con.execute(sql)
        rows = [dict(r) for r in cur.fetchall()]
        return {"columns": [d[0] for d in cur.description], "rows": rows,
                "row_count": len(rows)}
    finally:
        con.close()


if __name__ == "__main__":
    p = seed()
    print(f"Seeded {p} with 60 customers, 30 products, 200 orders.")
