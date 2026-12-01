import importlib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import train


def test_generate_is_reproducible():
    a = train.generate(500)
    b = train.generate(500)
    assert a.equals(b)
    assert set(a.columns) == set(train.FEATURES + ["high_risk"])
    assert 0.2 < a.high_risk.mean() < 0.4


def test_train_beats_baseline():
    report = train.main(n_rows=3000)
    assert report["best_metrics"]["accuracy"] > report["baseline"]["accuracy"]
    assert report["best_metrics"]["f1"] > 0.5
    assert Path("model.joblib").exists()
    assert Path("metrics.json").exists()


def test_predict_endpoint_shape_and_determinism():
    train.main(n_rows=3000)  # ensure a fresh model exists
    import app
    importlib.reload(app)
    from fastapi.testclient import TestClient
    client = TestClient(app.app)
    assert client.get("/health").json()["model_loaded"] is True
    payload = {"volatility": 0.8, "leverage": 6.0, "liquidity": 0.1,
               "debt_ratio": 0.9, "returns_1y": -0.3, "market_cap_log": 9.0,
               "sector": 1}
    r1 = client.post("/predict", json=payload)
    r2 = client.post("/predict", json=payload)
    assert r1.status_code == 200
    assert r1.json() == r2.json(), "predictions must be deterministic"
    body = r1.json()
    assert body["high_risk"] is True  # extreme risk profile
    assert 0.0 <= body["probability_high_risk"] <= 1.0
    assert body["risk_label"] in ("high", "low")
