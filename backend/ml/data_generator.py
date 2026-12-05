"""Reproducible SYNTHETIC sales generator (weekly pattern + yearly season + trend + noise + rare spikes).

Used only for demonstration/testing. Anything trained on it must be labelled synthetic.
Run:  python -m ml.data_generator            -> writes data/sample/synthetic_sales.csv
"""
from __future__ import annotations

from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

WEEKLY = np.array([1.10, 1.05, 1.00, 1.00, 1.05, 1.15, 0.70])  # Mon..Sun


def generate_daily_sales(medicine_ids, n_days: int = 540, seed: int = 42,
                         end_date: date | None = None, missing_rate: float = 0.02) -> pd.DataFrame:
    end = pd.Timestamp(end_date or date.today()).normalize()
    idx = pd.date_range(end=end, periods=n_days, freq="D")
    doy = np.asarray(idx.dayofyear)
    dow = np.asarray(idx.dayofweek)
    frames = []
    for mid in medicine_ids:
        rng = np.random.default_rng(seed * 1000 + int(mid))
        base = rng.uniform(4, 30)
        amp, phase = rng.uniform(0.0, 0.45), rng.uniform(0, 2 * np.pi)
        season = 1 + amp * np.sin(2 * np.pi * doy / 365.25 + phase)
        trend = 1 + rng.uniform(-0.0004, 0.0012) * np.arange(n_days)
        lam = base * WEEKLY[dow] * season * trend
        qty = rng.poisson(lam)
        spikes = rng.random(n_days) < 0.012
        qty = np.where(spikes, (qty * rng.uniform(2, 3.5, n_days)).astype(int), qty)
        keep = rng.random(n_days) >= missing_rate  # simulate days with no record
        frames.append(pd.DataFrame({"medicine_id": int(mid), "sale_date": idx.date,
                                    "quantity_sold": qty.astype(int)})[keep])
    return pd.concat(frames, ignore_index=True)


if __name__ == "__main__":
    out = Path("data/sample/synthetic_sales.csv")
    out.parent.mkdir(parents=True, exist_ok=True)
    df = generate_daily_sales(range(1, 9))
    df.to_csv(out, index=False)
    print(f"Wrote {len(df)} rows to {out} (SYNTHETIC demonstration data)")
