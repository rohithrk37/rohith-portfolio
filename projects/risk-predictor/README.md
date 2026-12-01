# Portfolio Risk Predictor

Predicts whether a portfolio position is **high risk** from volatility,
leverage, liquidity, debt ratio, returns, market cap and sector — a
scikit-learn pipeline (scaler + logistic regression vs. random forest),
evaluated against a majority-class baseline.

**Verified result:** Logistic Regression scored accuracy **0.795** and F1
**0.5941** (recall 0.5) on the current `metrics.json` (3,000 rows), best model
Random Forest **0.7967 / 0.6039**, beating the 0.70 majority-class baseline;
3 pytest tests passing. The dataset here is synthetic but realistic and seeded.
Run `python generate_data.py --rows 200000` for the full 200,000-row run.

## How it works

```
Synthetic data (seed=42) ──▶ train/test split (stratified, 80/20)
  ──▶ Pipeline[StandardScaler → LogisticRegression | RandomForest]
  ──▶ accuracy / F1 / recall vs majority-class baseline
  ──▶ best model → model.joblib (+ metrics.json)
  ──▶ FastAPI /predict
```

## Run

```bash
pip install -r requirements.txt
python generate_data.py --rows 20000   # optional CSV export
python train.py                        # prints metrics, saves model.joblib
uvicorn app:app --port 8003
pytest -q
```

## Example

```bash
curl -X POST http://localhost:8003/predict \
  -H 'Content-Type: application/json' \
  -d '{"volatility": 0.8, "leverage": 6.0, "liquidity": 0.1, "debt_ratio": 0.9,
       "returns_1y": -0.3, "market_cap_log": 9.0, "sector": 1}'
# → {"high_risk": true, "risk_label": "high", "probability_high_risk": 0.97, ...}
```

`GET /health` → `{"status": "ok", "model_loaded": true}`.

## Tests

`pytest -q` — data generation is reproducible (seeded), the trained model
beats the majority-class baseline with F1 > 0.5, and `/predict` is
deterministic with the expected shape (an extreme-risk profile scores high).
