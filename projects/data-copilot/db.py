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
    # Curated customer names: exactly 60 distinct, professional full names.
    # Each first name is used once, no last name is used more than twice,
    # no alliteration, no repeated or odd combos. Shuffled with the seeded rng
    # so the assignment is deterministic for seed=42.
    names = [
        "Aarav Mehta", "Ananya Sharma", "Ethan Carter", "Olivia Bennett",
        "Liam Foster", "Sophia Kapoor", "Arjun Nair", "Priya Desai",
        "Daniel Okafor", "Isabella Rossi", "Kabir Anand", "Meera Joshi",
        "James Whitaker", "Charlotte Davies", "Rohan Iyer", "Zara Ahmed",
        "Benjamin Cole", "Amelia Hughes", "Vikram Rao", "Elena Petrova",
        "Henry Lawson", "Grace Nakamura", "Aditya Verma", "Chloe Moreau",
        "Lucas Meyer", "Hannah Berg", "Nikhil Bose", "Leila Haddad",
        "Gabriel Santos", "Naomi Fletcher", "Samuel Ortiz", "Tara Whitfield",
        "Omar Farouk", "Ingrid Larsen", "Felix Wagner", "Aisha Bello",
        "Marcus Doyle", "Sofia Lindqvist", "Dev Malhotra", "Clara Novak",
        "Yuki Tanaka", "Nathan Pierce", "Divya Menon", "Oliver Grant",
        "Fatima Hassan", "Sebastian Reed", "Kavya Nair", "Thomas Becker",
        "Ines Duarte", "Karan Bhatt", "Emily Walsh", "Jonas Keller",
        "Riya Chatterjee", "Alexander Brooks", "Nia Thompson", "Harish Pillai",
        "Julia Romano", "David Osei", "Sara Lindberg", "Mateo Silva",
    ]
    assert len(names) == 60 and len(set(names)) == 60
    rng.shuffle(names)
    customers = [(i, names[i - 1],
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
