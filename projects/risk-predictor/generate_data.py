"""Generate a synthetic-but-realistic portfolio risk dataset.

Seeded (seed=42) so results are reproducible. The full-scale run is
200,000 rows; the default here is 20,000 rows so training stays fast on a
laptop — pass --rows 200000 for the full scale. Label: high risk if a
combination of high volatility, high leverage and low liquidity.
"""
from __future__ import annotations

import argparse

import numpy as np
import pandas as pd

RNG = np.random.default_rng(42)


def generate(n: int = 20000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    volatility = rng.normal(0.22, 0.12, n).clip(0.02, 0.9)
    leverage = rng.normal(2.0, 1.2, n).clip(0.5, 8.0)
    liquidity = rng.normal(0.6, 0.2, n).clip(0.05, 1.0)
    debt_ratio = rng.normal(0.45, 0.18, n).clip(0.0, 0.95)
    returns_1y = rng.normal(0.08, 0.18, n)
    market_cap = rng.lognormal(10, 1.5, n)
    sector = rng.integers(0, 5, n)
    # Latent risk score: the true (hidden) signal the model must recover.
    score = (0.9 * volatility + 0.5 * leverage / 8 + 0.6 * debt_ratio
             - 0.8 * liquidity - 0.4 * returns_1y
             + rng.normal(0, 0.25, n))
    high_risk = (score > np.quantile(score, 0.70)).astype(int)
    return pd.DataFrame({
        "volatility": volatility, "leverage": leverage, "liquidity": liquidity,
        "debt_ratio": debt_ratio, "returns_1y": returns_1y,
        "market_cap_log": np.log(market_cap), "sector": sector,
        "high_risk": high_risk})


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--rows", type=int, default=20000)
    p.add_argument("--out", default="data/portfolio.csv")
    a = p.parse_args()
    import pathlib
    pathlib.Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    df = generate(a.rows)
    df.to_csv(a.out, index=False)
    print(f"Wrote {len(df)} rows to {a.out}; high-risk share: {df.high_risk.mean():.3f}")
