import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from fastapi.testclient import TestClient

from app import app
from db import DB_PATH, execute_safe, seed
from translator import translate

client = TestClient(app)


@pytest.fixture(scope="module", autouse=True)
def _seed():
    seed()
    yield


def test_revenue_sql_executes_and_matches_sqlite():
    t = translate("What is the total revenue?")
    assert "SUM" in t["sql"] and "SELECT" in t["sql"]
    result = execute_safe(t["sql"])
    assert result["row_count"] == 1
    con = sqlite3.connect(DB_PATH)
    expected = con.execute(
        "SELECT SUM(p.price*o.quantity) FROM orders o JOIN products p ON p.id=o.product_id"
    ).fetchone()[0]
    con.close()
    assert abs(result["rows"][0]["total_revenue"] - expected) < 0.01


def test_top_n_customers():
    t = translate("Show me the top 5 customers by spend")
    result = execute_safe(t["sql"])
    assert result["row_count"] == 5
    spends = [r["total_spent"] for r in result["rows"]]
    assert spends == sorted(spends, reverse=True)


def test_group_by_category():
    t = translate("Sales by category")
    result = execute_safe(t["sql"])
    assert result["row_count"] >= 1
    assert "category" in result["columns"]


def test_unsafe_sql_is_rejected():
    with pytest.raises(ValueError):
        execute_safe("DROP TABLE customers")
    with pytest.raises(ValueError):
        execute_safe("DELETE FROM orders")


def test_ask_endpoint():
    resp = client.post("/ask", json={"question": "How many customers are there?"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["rows"][0]["total_customers"] == 60
    assert body["explanation"]
