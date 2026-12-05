"""Train/evaluate forecasting models on SYNTHETIC data and save metrics + models.
Run:  python -m ml.train_forecast
Outputs: data/sample/synthetic_sales.csv, ml/models/metrics.json, ml/models/*.joblib
"""
from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

import numpy as np

from ml.data_generator import generate_daily_sales
from ml.forecasting import HORIZONS, evaluate_models, forecast_series, to_daily_series

SEED, N_DAYS, MEDICINES = 42, 540, list(range(1, 9))


def main():
    df = generate_daily_sales(MEDICINES, n_days=N_DAYS, seed=SEED)
    Path("data/sample").mkdir(parents=True, exist_ok=True)
    df.to_csv("data/sample/synthetic_sales.csv", index=False)
    model_dir = Path("ml/models")
    agg = {h: defaultdict(lambda: {"mae": [], "rmse": [], "wape": [], "wins": 0}) for h in HORIZONS}
    for mid in MEDICINES:
        d = df[df.medicine_id == mid]
        series = to_daily_series(d.sale_date, d.quantity_sold)
        for h in HORIZONS:
            ev = evaluate_models(series, h)
            if ev is None:
                continue
            for name, m in ev["metrics"].items():
                a = agg[h][name]
                a["mae"].append(m["mae"]); a["rmse"].append(m["rmse"])
                if m["wape"] is not None:
                    a["wape"].append(m["wape"])
            agg[h][ev["best"]]["wins"] += 1
            forecast_series(series, h, save_dir=model_dir, tag=f"synthetic_med{mid}_h{h}")
    result = {"data_basis": "SYNTHETIC demonstration data (seed %d, %d days, %d medicines)" % (SEED, N_DAYS, len(MEDICINES)),
              "split": "chronological: first 80% train (with H-day gap), last 20% test",
              "metrics_are_means_over_medicines": True, "horizons": {}}
    for h in HORIZONS:
        result["horizons"][str(h)] = {
            name: {"mean_mae": round(float(np.mean(a["mae"])), 2), "mean_rmse": round(float(np.mean(a["rmse"])), 2),
                   "mean_wape": round(float(np.mean(a["wape"])), 4) if a["wape"] else None, "times_best": a["wins"]}
            for name, a in agg[h].items()}
    Path("ml/models/metrics.json").write_text(json.dumps(result, indent=2))
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
