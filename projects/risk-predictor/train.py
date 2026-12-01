"""Train + evaluate the risk pipeline; saves model.joblib.

Pipeline: StandardScaler → LogisticRegression (interpretable baseline) and
a RandomForest comparison. Prints accuracy / F1 / recall vs a majority-class
baseline, so the improvement is measured, not asserted.
"""
from __future__ import annotations

import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from generate_data import generate

FEATURES = ["volatility", "leverage", "liquidity", "debt_ratio",
            "returns_1y", "market_cap_log", "sector"]


def evaluate(model, X_test, y_test) -> dict:
    pred = model.predict(X_test)
    return {"accuracy": round(float(accuracy_score(y_test, pred)), 4),
            "f1": round(float(f1_score(y_test, pred)), 4),
            "recall": round(float(recall_score(y_test, pred)), 4)}


def main(n_rows: int = 20000):
    df = generate(n_rows)
    X_train, X_test, y_train, y_test = train_test_split(
        df[FEATURES], df["high_risk"], test_size=0.2, random_state=42,
        stratify=df["high_risk"])
    baseline = {"accuracy": round(float(max(y_test.mean(), 1 - y_test.mean())), 4),
                "f1": 0.0, "recall": 0.0}
    print(f"Baseline (majority class): {baseline}")

    lr = Pipeline([("scaler", StandardScaler()),
                   ("clf", LogisticRegression(max_iter=1000))])
    lr.fit(X_train, y_train)
    lr_metrics = evaluate(lr, X_test, y_test)
    print(f"LogisticRegression: {lr_metrics}")

    rf = Pipeline([("scaler", StandardScaler()),
                   ("clf", RandomForestClassifier(n_estimators=200, random_state=42,
                                                  n_jobs=-1))])
    rf.fit(X_train, y_train)
    rf_metrics = evaluate(rf, X_test, y_test)
    print(f"RandomForest: {rf_metrics}")

    best, best_metrics = (rf, rf_metrics) if rf_metrics["f1"] >= lr_metrics["f1"] else (lr, lr_metrics)
    joblib.dump(best, "model.joblib")
    report = {"rows": n_rows, "features": FEATURES, "baseline": baseline,
              "logistic_regression": lr_metrics, "random_forest": rf_metrics,
              "best": "random_forest" if best is rf else "logistic_regression",
              "best_metrics": best_metrics}
    Path("metrics.json").write_text(json.dumps(report, indent=2))
    print(f"Saved model.joblib ({report['best']}) and metrics.json")
    return report


if __name__ == "__main__":
    main()
