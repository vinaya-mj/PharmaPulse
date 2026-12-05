"""Demand forecasting: baselines vs ML, chronological split, MAE/RMSE/WAPE.

Method: "direct multi-horizon". For every day t we predict TOTAL demand of the next H days (H = 7, 15, 30)
from features that use only data up to day t. Models compared on the held-out LAST 20% of time:
  baselines: naive_last_period, moving_avg_28d      ML: ridge, random_forest, gradient_boosting
Leakage control: training rows are cut `H` days before the test period so no training target overlaps it.
"""
from __future__ import annotations

from datetime import date
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

HORIZONS = (7, 15, 30)
MIN_DAYS_ANY = 30      # below this: no forecast at all
MIN_DAYS_ML = 180      # below this: simple moving average only (no honest evaluation possible)
MIN_ROWS_ML = 80
BASELINES = ("naive_last_period", "moving_avg_28d")
FEATURE_COLS = ["mean7", "mean14", "mean28", "mean56", "std28", "trend", "lag7", "last_h",
                "season_sin", "season_cos"]
FEATURE_LABELS = {
    "mean7": "average daily sales over the last 7 days", "mean14": "average daily sales over the last 14 days",
    "mean28": "average daily sales over the last 28 days", "mean56": "average daily sales over the last 56 days",
    "std28": "how much daily sales fluctuate (last 28 days)", "trend": "recent sales trend (7-day vs 28-day)",
    "lag7": "sales exactly one week ago", "last_h": "total sales in the previous equal-length period",
    "season_sin": "time of year (seasonality)", "season_cos": "time of year (seasonality)"}


def to_daily_series(dates, qtys, end: date | None = None) -> pd.Series:
    """Daily series with missing days filled with 0 (no record = no sale), negatives clipped,
    and absurd outliers (likely data-entry errors) capped."""
    s = pd.Series(np.asarray(qtys, dtype=float), index=pd.to_datetime(list(dates)))
    s = s.groupby(level=0).sum()
    last = max(s.index.max(), pd.Timestamp(end)) if end else s.index.max()
    s = s.reindex(pd.date_range(s.index.min(), last, freq="D")).fillna(0.0).clip(lower=0.0)
    if len(s) >= MIN_DAYS_ANY and s.quantile(0.90) > 0:
        s = s.clip(upper=s.quantile(0.90) * 6)   # keeps genuine spikes, caps absurd entries
    return s


def build_features(s: pd.Series, horizon: int) -> pd.DataFrame:
    f = pd.DataFrame(index=s.index)
    f["mean7"], f["mean14"] = s.rolling(7).mean(), s.rolling(14).mean()
    f["mean28"], f["mean56"] = s.rolling(28).mean(), s.rolling(56).mean()
    f["std28"] = s.rolling(28).std()
    f["trend"] = f["mean7"] / (f["mean28"] + 1e-6)
    f["lag7"] = s.shift(7)
    f["last_h"] = s.rolling(horizon).sum()
    mid_doy = np.asarray((s.index + pd.to_timedelta(horizon // 2, unit="D")).dayofyear)
    f["season_sin"], f["season_cos"] = np.sin(2 * np.pi * mid_doy / 365.25), np.cos(2 * np.pi * mid_doy / 365.25)
    return f


def _make_models():
    return {"ridge": make_pipeline(StandardScaler(), Ridge(alpha=1.0)),
            "random_forest": RandomForestRegressor(n_estimators=60, max_depth=8, min_samples_leaf=5,
                                                   random_state=42, n_jobs=1),
            "gradient_boosting": GradientBoostingRegressor(n_estimators=80, max_depth=3, learning_rate=0.08,
                                                           random_state=42)}


def _metrics(y, p) -> dict:
    y, p = np.asarray(y, float), np.asarray(p, float)
    err = p - y
    wape = float(np.abs(err).sum() / y.sum()) if y.sum() > 0 else None
    return {"mae": round(float(np.abs(err).mean()), 3), "rmse": round(float(np.sqrt((err ** 2).mean())), 3),
            "wape": None if wape is None else round(wape, 4)}


def _top_drivers(model, cols, k=3):
    est = model[-1] if hasattr(model, "steps") else model
    imp = np.abs(est.coef_) if hasattr(est, "coef_") else getattr(est, "feature_importances_", None)
    if imp is None or np.sum(imp) == 0:
        return []
    imp = np.asarray(imp, float) / np.sum(imp)
    order = np.argsort(imp)[::-1]
    out, seen = [], set()
    for i in order:
        label = FEATURE_LABELS[cols[i]]
        if label in seen:
            continue
        seen.add(label)
        out.append({"factor": label, "importance": round(float(imp[i]), 3)})
        if len(out) == k:
            break
    return out


def evaluate_models(series: pd.Series, horizon: int) -> dict | None:
    data = build_features(series, horizon)
    data["y"] = series.rolling(horizon).sum().shift(-horizon)
    data = data.dropna()
    n = len(data)
    if n < MIN_ROWS_ML:
        return None
    cut = int(n * 0.8)
    train, test = data.iloc[:max(cut - horizon, 0)], data.iloc[cut:]   # gap of `horizon` rows = no leakage
    if len(train) < 40 or len(test) < 10:
        return None
    preds = {"naive_last_period": test["last_h"].to_numpy(), "moving_avg_28d": test["mean28"].to_numpy() * horizon}
    fitted = {}
    for name, m in _make_models().items():
        m.fit(train[FEATURE_COLS], train["y"])
        fitted[name] = m
        preds[name] = np.clip(m.predict(test[FEATURE_COLS]), 0, None)
    metrics = {k: _metrics(test["y"], v) for k, v in preds.items()}
    best = min(metrics, key=lambda k: metrics[k]["rmse"])
    return {"metrics": metrics, "best": best, "n_train": len(train), "n_test": len(test),
            "split": {"train_last_feature_date": str(train.index[-1].date()),
                      "test_first_feature_date": str(test.index[0].date()),
                      "test_last_feature_date": str(test.index[-1].date()), "horizon_days": horizon},
            "drivers": _top_drivers(fitted[best], FEATURE_COLS) if best in fitted else [],
            "_test": test, "_preds": preds}


def backtest_points(ev: dict, horizon: int) -> list[dict]:
    """Predicted vs actual for the test period, one point per non-overlapping window."""
    test, pred = ev["_test"], ev["_preds"][ev["best"]]
    return [{"window_start": str((test.index[i] + pd.Timedelta(days=1)).date()),
             "actual": round(float(test["y"].iloc[i]), 1), "predicted": round(float(pred[i]), 1)}
            for i in range(0, len(test), horizon)]


def public(ev: dict) -> dict:
    return {k: v for k, v in ev.items() if not k.startswith("_")}


def forecast_series(series: pd.Series, horizon: int, save_dir: Path | None = None, tag: str = "") -> dict:
    days = len(series)
    base = {"horizon_days": horizon, "history_days": days, "mae": None, "rmse": None}
    if days < MIN_DAYS_ANY:
        return {**base, "predicted_demand": None, "model_name": "none",
                "limitation_note": f"Only {days} days of sales history (need at least {MIN_DAYS_ANY}). No forecast made."}
    ev = evaluate_models(series, horizon) if days >= MIN_DAYS_ML else None
    if ev is None:
        daily = float(series.iloc[-min(28, days):].mean())
        return {**base, "predicted_demand": round(daily * horizon, 1), "model_name": "moving_average_fallback",
                "limitation_note": (f"Only {days} days of history (ML needs at least {MIN_DAYS_ML}). A simple "
                                    "moving average was used and its accuracy could not be evaluated.")}
    best, m = ev["best"], ev["metrics"][ev["best"]]
    feats = build_features(series, horizon).iloc[[-1]]
    if best == "naive_last_period":
        value = float(feats["last_h"].iloc[0])
    elif best == "moving_avg_28d":
        value = float(feats["mean28"].iloc[0] * horizon)
    else:
        full = build_features(series, horizon)
        full["y"] = series.rolling(horizon).sum().shift(-horizon)
        full = full.dropna()
        model = _make_models()[best].fit(full[FEATURE_COLS], full["y"])
        value = float(max(model.predict(feats[FEATURE_COLS])[0], 0))
        if save_dir:
            Path(save_dir).mkdir(parents=True, exist_ok=True)
            joblib.dump(model, Path(save_dir) / f"{tag or 'model'}_{best}.joblib", compress=3)
    return {**base, "predicted_demand": round(value, 1), "model_name": best, "mae": m["mae"], "rmse": m["rmse"],
            "limitation_note": ("Best model chosen by RMSE on the most recent 20% of history. "
                                "Past patterns may not continue (new outbreaks, supply changes, price changes).")}
