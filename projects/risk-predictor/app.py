"""FastAPI service for Portfolio Risk Prediction."""
from __future__ import annotations

import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field

from train import FEATURES

app = FastAPI(title="Portfolio Risk Predictor", version="1.0.0")
_model = joblib.load("model.joblib") if __import__("pathlib").Path("model.joblib").exists() else None


class PredictRequest(BaseModel):
    volatility: float = Field(..., ge=0, le=1)
    leverage: float = Field(..., ge=0, le=10)
    liquidity: float = Field(..., ge=0, le=1)
    debt_ratio: float = Field(..., ge=0, le=1)
    returns_1y: float = Field(..., ge=-1, le=2)
    market_cap_log: float = Field(..., ge=0, le=20)
    sector: int = Field(..., ge=0, le=4)


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": _model is not None}


@app.post("/predict")
def predict(req: PredictRequest):
    if _model is None:
        return {"error": "model.joblib not found — run: python train.py"}
    x = pd.DataFrame([[getattr(req, f) for f in FEATURES]], columns=FEATURES)
    proba = _model.predict_proba(x)[0]
    pred = int(_model.predict(x)[0])
    return {"high_risk": bool(pred), "risk_label": "high" if pred else "low",
            "probability_high_risk": round(float(proba[1]), 4),
            "features": req.model_dump()}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003)
