from datetime import date, datetime, timedelta
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.deps import require_roles, UserProxy
from app.db.mongodb import get_mongo_db, MongoDBManager
from app.services.expiry_service import days_remaining, expiry_status
from ml.forecasting import (
    HORIZONS, MIN_DAYS_ANY, MIN_DAYS_ML, backtest_points,
    evaluate_models, forecast_series, public, to_daily_series
)
from ml.shortage import assess_shortage
from ml.expiry_risk import assess_batch_expiry_risk

router = APIRouter(prefix="/api/ml", tags=["ai-ml"])


def _parse_date(d) -> date:
    if isinstance(d, date):
        return d
    if isinstance(d, datetime):
        return d.date()
    if isinstance(d, str):
        return date.fromisoformat(d.split("T")[0])
    return date.today()


async def _get_medicine_series(db, pharmacy_id: int, medicine_id: int):
    cursor = db["sales_history"].find(
        {"pharmacy_id": pharmacy_id, "medicine_id": medicine_id}
    ).sort("sale_date", 1)

    rows = []
    async for r in cursor:
        rows.append((_parse_date(r["sale_date"]), r.get("quantity_sold", 0), bool(r.get("is_synthetic", 0))))

    if not rows:
        return None, False

    dates = [r[0] for r in rows]
    qtys = [r[1] for r in rows]
    is_synthetic = any(r[2] for r in rows)
    series = to_daily_series(dates, qtys, end=date.today())
    return series, is_synthetic


async def _resolve_pharmacy(db, user: UserProxy, pharmacy_id: int | None = None) -> dict:
    if user.role == "pharmacy_owner":
        ph = await db["pharmacies"].find_one({"owner_id": user.id})
        if not ph:
            raise HTTPException(404, "Pharmacy profile not found")
        return ph
    elif user.role.lower() in ("admin", "state_admin"):
        if pharmacy_id:
            ph = await db["pharmacies"].find_one({"id": pharmacy_id})
            if not ph:
                raise HTTPException(404, f"Pharmacy with ID {pharmacy_id} not found")
            return ph
        ph = await db["pharmacies"].find_one({"status": {"$in": ["verified", "approved"]}}, sort=[("id", 1)])
        if not ph:
            ph = await db["pharmacies"].find_one({}, sort=[("id", 1)])
        if not ph:
            raise HTTPException(404, "No registered pharmacy found in database")
        return ph
    raise HTTPException(403, "Access restricted to authorized personnel")


@router.get("/forecast/{medicine_id}")
async def get_medicine_forecast(
    medicine_id: int,
    pharmacy_id: int | None = None,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("pharmacy_owner", "admin")),
):
    if user.role == "pharmacy_owner":
        ph = await db["pharmacies"].find_one({"owner_id": user.id})
        if not ph:
            raise HTTPException(404, "Pharmacy profile not found")
        pid = ph["id"]
    else:
        if pharmacy_id:
            pid = pharmacy_id
        else:
            first_ph = await db["pharmacies"].find_one({}, sort=[("id", 1)])
            pid = first_ph["id"] if first_ph else None
        if not pid:
            raise HTTPException(404, "No pharmacy found")

    med = await db["medicines"].find_one({"id": medicine_id})
    if not med:
        raise HTTPException(404, "Medicine not found")

    series, is_synthetic = await _get_medicine_series(db, pid, medicine_id)
    if series is None or len(series) == 0:
        return {
            "medicine": {"id": med["id"], "name": med["name"], "brand": med["brand"], "strength": med.get("strength")},
            "history_days": 0,
            "has_sufficient_data": False,
            "limitation_note": "No sales history recorded for this medicine at this pharmacy.",
            "forecasts": {},
            "model_comparison": None,
            "feature_drivers": [],
            "backtest_points": [],
            "recent_sales": [],
        }

    history_days = len(series)
    forecasts = {}
    eval_15 = None
    save_dir = Path("ml/models")

    for h in HORIZONS:
        fc = forecast_series(series, h, save_dir=save_dir, tag=f"ph{pid}_med{medicine_id}_h{h}")
        forecasts[str(h)] = fc
        if h == 15 and history_days >= MIN_DAYS_ML:
            eval_15 = evaluate_models(series, 15)

    model_comparison = None
    drivers = []
    points = []
    if eval_15:
        model_comparison = {
            "metrics": eval_15["metrics"],
            "best_model": eval_15["best"],
            "train_samples": eval_15["n_train"],
            "test_samples": eval_15["n_test"],
            "split_info": eval_15["split"]
        }
        drivers = eval_15.get("drivers", [])
        points = backtest_points(eval_15, 15)

    recent_slice = series.tail(60)
    recent_sales = [
        {"date": str(d.date()), "quantity": int(q)}
        for d, q in recent_slice.items()
    ]

    return {
        "medicine": {
            "id": med["id"],
            "name": med["name"],
            "brand": med["brand"],
            "strength": med.get("strength"),
            "category": med.get("category"),
        },
        "history_days": history_days,
        "is_synthetic_basis": is_synthetic,
        "has_sufficient_data": history_days >= MIN_DAYS_ANY,
        "forecasts": forecasts,
        "model_comparison": model_comparison,
        "feature_drivers": drivers,
        "backtest_points": points,
        "recent_sales": recent_sales,
    }


@router.post("/forecast/save-all")
async def generate_and_save_all_forecasts(
    pharmacy_id: int | None = None,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("pharmacy_owner", "admin")),
):
    ph = await _resolve_pharmacy(db, user, pharmacy_id)
    med_ids = await db["sales_history"].distinct("medicine_id", {"pharmacy_id": ph["id"]})

    count = 0
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    for mid in med_ids:
        series, is_synthetic = await _get_medicine_series(db, ph["id"], mid)
        if series is None or len(series) < MIN_DAYS_ANY:
            continue

        for h in HORIZONS:
            fc = forecast_series(series, h)
            if fc.get("predicted_demand") is not None:
                next_id = await MongoDBManager.get_next_id("demand_forecasts")
                await db["demand_forecasts"].update_one(
                    {
                        "pharmacy_id": ph["id"],
                        "medicine_id": mid,
                        "horizon_days": h
                    },
                    {
                        "$set": {
                            "predicted_demand": fc["predicted_demand"],
                            "model_name": fc["model_name"],
                            "mae": fc.get("mae"),
                            "rmse": fc.get("rmse"),
                            "is_synthetic_basis": 1 if is_synthetic else 0,
                            "limitation_note": fc.get("limitation_note"),
                            "created_at": now_str,
                        },
                        "$setOnInsert": {
                            "id": next_id,
                            "pharmacy_id": ph["id"],
                            "medicine_id": mid,
                            "horizon_days": h
                        }
                    },
                    upsert=True
                )
                count += 1

    return {"message": f"Saved {count} demand forecasts across {len(med_ids)} medicines in MongoDB Atlas"}


@router.get("/shortages")
async def get_shortage_predictions(
    pharmacy_id: int | None = None,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("pharmacy_owner", "admin")),
):
    ph = await _resolve_pharmacy(db, user, pharmacy_id)
    today = date.today().isoformat()
    lead_time = ph.get("supplier_lead_time_days") or 3

    cursor = db["medicines"].find({}).sort("name", 1)
    medicines = []
    async for m in cursor:
        medicines.append(m)

    results = []
    counts = {"High": 0, "Medium": 0, "Low": 0}

    for m in medicines:
        batches_cursor = db["medicine_batches"].find({
            "pharmacy_id": ph["id"],
            "medicine_id": m["id"],
            "expiry_date": {"$gt": today}
        })
        current_stock = 0
        async for b in batches_cursor:
            current_stock += b.get("quantity", 0)

        series, is_synth = await _get_medicine_series(db, ph["id"], m["id"])
        if series is not None and len(series) >= 14:
            recent_series = series.tail(28)
            daily_demand = float(recent_series.mean())
            std_daily = float(recent_series.std()) if len(recent_series) > 1 else 1.0
            is_limited = len(series) < MIN_DAYS_ML
        else:
            daily_demand = 0.0
            std_daily = 0.0
            is_limited = True

        shortage_info = assess_shortage(
            current_stock=current_stock,
            daily_demand=daily_demand,
            std_daily=std_daily,
            lead_time_days=lead_time,
            forecast_limited=is_limited
        )

        risk = shortage_info["risk_level"]
        counts[risk] += 1

        results.append({
            "medicine": {
                "id": m["id"],
                "name": m["name"],
                "brand": m.get("brand"),
                "strength": m.get("strength"),
                "category": m.get("category"),
            },
            "current_stock": current_stock,
            "daily_demand": round(daily_demand, 2),
            "lead_time_days": lead_time,
            **shortage_info
        })

    risk_order = {"High": 0, "Medium": 1, "Low": 2}
    results.sort(key=lambda x: (risk_order[x["risk_level"]], x["days_of_cover"] or 9999))

    return {
        "summary": counts,
        "supplier_lead_time_days": lead_time,
        "items": results
    }


@router.get("/expiry-risks")
async def get_expiry_risk_predictions(
    pharmacy_id: int | None = None,
    warning_days: int = Query(60, ge=15, le=365),
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("pharmacy_owner", "admin")),
):
    ph = await _resolve_pharmacy(db, user, pharmacy_id)
    batches_cursor = db["medicine_batches"].find({
        "pharmacy_id": ph["id"],
        "quantity": {"$gt": 0}
    }).sort("expiry_date", 1)

    batches = []
    med_ids = set()
    async for b in batches_cursor:
        batches.append(b)
        med_ids.add(b["medicine_id"])

    meds_cursor = db["medicines"].find({"id": {"$in": list(med_ids)}})
    med_map = {}
    async for m in meds_cursor:
        med_map[m["id"]] = m

    grouped: dict[int, list] = {}
    for b in batches:
        m = med_map.get(b["medicine_id"], {"id": b["medicine_id"], "name": "Unknown", "brand": "", "strength": ""})
        grouped.setdefault(m["id"], []).append((b, m))

    results = []
    summary = {"High": 0, "Medium": 0, "Low": 0, "Expired": 0}
    total_waste_value = 0.0

    for mid, b_list in grouped.items():
        series, _ = await _get_medicine_series(db, ph["id"], mid)
        daily_demand = float(series.tail(28).mean()) if series is not None and len(series) >= 7 else 0.5

        qty_ahead = 0
        for b, m in b_list:
            exp_d = _parse_date(b.get("expiry_date"))
            d_remaining = days_remaining(exp_d)
            risk = assess_batch_expiry_risk(
                quantity=b.get("quantity", 0),
                days_to_expiry=d_remaining,
                daily_demand=daily_demand,
                qty_ahead=qty_ahead
            )

            risk_level = risk["risk_level"]
            summary[risk_level] += 1
            if risk_level in ("High", "Expired"):
                total_waste_value += risk["expected_unsold_qty"] * float(b.get("purchase_price", 0.0))

            results.append({
                "batch_id": b.get("id"),
                "batch_number": b.get("batch_number"),
                "medicine": {
                    "id": m.get("id"),
                    "name": m.get("name"),
                    "brand": m.get("brand"),
                    "strength": m.get("strength"),
                    "transferable": bool(m.get("transferable", True)),
                    "cold_chain": bool(m.get("cold_chain", False)),
                },
                "quantity": b.get("quantity", 0),
                "purchase_price": b.get("purchase_price", 0.0),
                "expiry_date": exp_d.isoformat(),
                "daily_demand": round(daily_demand, 2),
                **risk
            })

            qty_ahead += b.get("quantity", 0)

    order = {"Expired": 0, "High": 1, "Medium": 2, "Low": 3}
    results.sort(key=lambda x: (order.get(x["risk_level"], 9), x["days_to_expiry"]))

    return {
        "summary": summary,
        "total_value_at_risk": round(total_waste_value, 2),
        "items": results
    }
