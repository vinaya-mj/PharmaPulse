from datetime import date, datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.db.mongodb import get_mongo_db
from app.core.deps import require_roles, UserProxy

router = APIRouter(prefix="/api/analytics", tags=["ai-prediction-features"])


def _val(x, default=None):
    if hasattr(x, "default"):
        return x.default
    return x if x is not None else default


def _parse_date(d):
    if not d:
        return None
    if isinstance(d, datetime):
        return d.date()
    if isinstance(d, date):
        return d
    try:
        return date.fromisoformat(str(d)[:10])
    except Exception:
        return None


class WhatIfSimulationRequest(BaseModel):
    medicine_id: int
    pharmacy_id: int | None = None
    demand_change_percent: float = Field(ge=-50.0, le=200.0)  # e.g. +20% or -10%
    supplier_lead_time_days: int = Field(default=3, ge=1, le=30)
    stock_adjustment_units: int = Field(default=0, ge=-5000, le=5000)


# =====================================================================
# 1. SEASONAL DEMAND PREDICTION (MongoDB Atlas)
# =====================================================================

@router.get("/seasonal-demand")
async def get_seasonal_demand_prediction(
    medicine_id: int | None = Query(default=None),
    pharmacy_id: int | None = Query(default=None),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("pharmacy_owner", "admin", "state_admin", "STATE_ADMIN")),
):
    """
    Analyzes historical sales patterns and applies seasonal epidemiological weights
    (Monsoon, Winter, Summer) to generate 7-day, 14-day, and 30-day demand forecasts.
    """
    today = date.today()
    current_month = today.month

    if current_month in (11, 12, 1, 2):
        active_season = "Winter"
        season_description = "Colder temperatures and winter air conditions drive elevated demand for respiratory medicines, cough formulations, and analgesics."
    elif current_month in (3, 4, 5):
        active_season = "Summer"
        season_description = "High summer ambient temperatures increase incidence of dehydration, gastrointestinal discomfort, heat exhaustion, and skin infections."
    else:
        active_season = "Monsoon (Rainy)"
        season_description = "Heavy rains and water stagnation lead to sharp spikes in water-borne infections, viral fevers, and acute gastrointestinal illnesses."

    clean_med_id = _val(medicine_id)
    clean_pharm_id = _val(pharmacy_id)

    # Fetch targeted medicines
    q = {}
    if clean_med_id:
        q["id"] = int(clean_med_id)

    meds = await db["medicines"].find(q).to_list(length=10)

    forecast_items = []
    past_90d_str = (today - timedelta(days=90)).isoformat()

    for m in meds:
        sales_match = {
            "medicine_id": m.get("id"),
            "sale_date": {"$gte": past_90d_str},
        }
        if clean_pharm_id:
            sales_match["pharmacy_id"] = int(clean_pharm_id)

        pipeline = [
            {"$match": sales_match},
            {"$group": {"_id": None, "total_sales": {"$sum": "$quantity_sold"}}}
        ]
        agg_cur = await db["sales_history"].aggregate(pipeline)
        agg_res = await agg_cur.to_list(length=1)
        total_90d_sales = agg_res[0]["total_sales"] if agg_res else 0
        baseline_daily_demand = max(round(total_90d_sales / 90.0, 2), 2.5)

        cat_lower = (m.get("category") or "").lower()
        med_lower = ((m.get("name") or "") + " " + (m.get("composition") or "")).lower()

        summer_mult = 1.0
        winter_mult = 1.0
        monsoon_mult = 1.0

        if any(w in cat_lower or w in med_lower for w in ["respiratory", "cough", "cold", "antihistamine", "analgesic", "paracetamol"]):
            winter_mult = 1.65
            monsoon_mult = 1.30
            summer_mult = 0.90
        elif any(w in cat_lower or w in med_lower for w in ["electrolyte", "ors", "hydration", "dermatology", "fungal", "skin"]):
            summer_mult = 1.70
            monsoon_mult = 1.25
            winter_mult = 0.85
        elif any(w in cat_lower or w in med_lower for w in ["antibiotic", "gastrointestinal", "diarrhea", "fever", "infection"]):
            monsoon_mult = 1.55
            summer_mult = 1.15
            winter_mult = 1.20

        active_multiplier = {
            "Winter": winter_mult,
            "Summer": summer_mult,
            "Monsoon (Rainy)": monsoon_mult,
        }.get(active_season, 1.0)

        predicted_daily = round(baseline_daily_demand * active_multiplier, 2)
        forecast_7d = int(round(predicted_daily * 7))
        forecast_14d = int(round(predicted_daily * 14))
        forecast_30d = int(round(predicted_daily * 30))

        # Build interactive day-by-day trend series for 30 days
        trend_series = []
        for d in range(1, 31):
            day_date = today + timedelta(days=d)
            cycle_factor = 1.15 if day_date.weekday() in (5, 6) else 0.95
            day_demand = round(predicted_daily * cycle_factor, 1)
            trend_series.append({
                "day": d,
                "date": day_date.isoformat(),
                "predicted_demand": day_demand,
            })

        forecast_items.append({
            "medicine_id": m.get("id"),
            "medicine_name": m.get("name"),
            "brand": m.get("brand"),
            "category": m.get("category"),
            "strength": m.get("strength"),
            "baseline_daily_demand": baseline_daily_demand,
            "active_season": active_season,
            "seasonal_multiplier": active_multiplier,
            "predicted_daily_demand": predicted_daily,
            "forecast_7_days": forecast_7d,
            "forecast_14_days": forecast_14d,
            "forecast_30_days": forecast_30d,
            "seasonal_comparison": {
                "summer_multiplier": summer_mult,
                "winter_multiplier": winter_mult,
                "monsoon_multiplier": monsoon_mult,
            },
            "trend_series": trend_series,
            "trend_explanation": f"Historical sales baseline of {baseline_daily_demand} units/day adjusted by {int((active_multiplier - 1) * 100):+d}% due to current {active_season} epidemiological profile for {m.get('category')}.",
        })

    return {
        "active_season": active_season,
        "season_description": season_description,
        "total_medicines_analyzed": len(forecast_items),
        "forecasts": forecast_items,
    }


# =====================================================================
# 2. WHAT-IF SIMULATION (MongoDB Atlas)
# =====================================================================

@router.post("/what-if-simulation")
async def run_what_if_simulation(
    data: WhatIfSimulationRequest,
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("pharmacy_owner", "admin", "state_admin", "STATE_ADMIN")),
):
    """
    Simulates inventory impact under altered demand scenarios (+10%, +20%, +30%, or custom shifts)
    and supplier fulfillment delays. Compares baseline vs simulated shortage risks.
    """
    med = await db["medicines"].find_one({"id": data.medicine_id})
    if not med:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Medicine not found.")

    today = date.today()
    today_str = today.isoformat()
    past_60d_str = (today - timedelta(days=60)).isoformat()

    # Calculate actual stock from batches
    stock_match = {
        "medicine_id": med.get("id"),
        "quantity": {"$gt": 0},
        "is_recalled": {"$ne": True},
    }
    if data.pharmacy_id:
        stock_match["pharmacy_id"] = data.pharmacy_id

    batches = await db["medicine_batches"].find(stock_match).to_list(length=1000)
    current_physical_stock = sum(
        b.get("quantity", 0) for b in batches
        if not _parse_date(b.get("expiry_date")) or _parse_date(b.get("expiry_date")) > today
    )

    # Calculate baseline consumption velocity
    sales_match = {
        "medicine_id": med.get("id"),
        "sale_date": {"$gte": past_60d_str},
    }
    if data.pharmacy_id:
        sales_match["pharmacy_id"] = data.pharmacy_id

    pipeline = [
        {"$match": sales_match},
        {"$group": {"_id": None, "total_sales": {"$sum": "$quantity_sold"}}}
    ]
    agg_cur = await db["sales_history"].aggregate(pipeline)
    agg_res = await agg_cur.to_list(length=1)
    total_sales = agg_res[0]["total_sales"] if agg_res else 0
    baseline_daily = max(round(total_sales / 60.0, 2), 3.0)

    # Baseline Calculations
    baseline_30d_demand = round(baseline_daily * 30, 1)
    baseline_days_supply = round(current_physical_stock / baseline_daily, 1) if baseline_daily > 0 else 999.0
    baseline_risk = "High" if baseline_days_supply <= 5 else ("Medium" if baseline_days_supply <= 15 else "Low")

    # Simulation Calculations
    demand_multiplier = 1.0 + (data.demand_change_percent / 100.0)
    simulated_daily = round(baseline_daily * demand_multiplier, 2)
    simulated_stock = max(0, current_physical_stock + data.stock_adjustment_units)
    simulated_30d_demand = round(simulated_daily * 30, 1)

    simulated_days_supply = round(simulated_stock / simulated_daily, 1) if simulated_daily > 0 else 999.0

    # Factoring in lead time delay
    buffer_days_needed = data.supplier_lead_time_days * 2
    if simulated_days_supply <= buffer_days_needed:
        simulated_risk = "High"
    elif simulated_days_supply <= buffer_days_needed * 2:
        simulated_risk = "Medium"
    else:
        simulated_risk = "Low"

    baseline_30d_balance = current_physical_stock - baseline_30d_demand
    simulated_30d_balance = simulated_stock - simulated_30d_demand

    projection_curve = []
    base_stock_tracker = float(current_physical_stock)
    sim_stock_tracker = float(simulated_stock)

    for day in range(1, 31):
        base_stock_tracker = max(0.0, base_stock_tracker - baseline_daily)
        sim_stock_tracker = max(0.0, sim_stock_tracker - simulated_daily)
        projection_curve.append({
            "day": day,
            "baseline_remaining_stock": round(base_stock_tracker, 1),
            "simulated_remaining_stock": round(sim_stock_tracker, 1),
        })

    return {
        "medicine": {
            "id": med.get("id"),
            "name": med.get("name"),
            "brand": med.get("brand"),
            "category": med.get("category"),
        },
        "simulation_parameters": {
            "demand_change_percent": data.demand_change_percent,
            "supplier_lead_time_days": data.supplier_lead_time_days,
            "stock_adjustment_units": data.stock_adjustment_units,
        },
        "baseline_scenario": {
            "current_stock": current_physical_stock,
            "daily_demand": baseline_daily,
            "monthly_demand": baseline_30d_demand,
            "days_of_supply": baseline_days_supply,
            "risk_level": baseline_risk,
            "projected_30d_balance": round(baseline_30d_balance, 1),
        },
        "simulated_scenario": {
            "simulated_stock": simulated_stock,
            "daily_demand": simulated_daily,
            "monthly_demand": simulated_30d_demand,
            "days_of_supply": simulated_days_supply,
            "risk_level": simulated_risk,
            "projected_30d_balance": round(simulated_30d_balance, 1),
        },
        "variance_analysis": {
            "days_supply_difference": round(simulated_days_supply - baseline_days_supply, 1),
            "demand_difference_units": round(simulated_30d_demand - baseline_30d_demand, 1),
            "risk_escalated": baseline_risk != simulated_risk and simulated_risk in ("High", "Medium"),
            "stockout_expected_by_day": int(simulated_days_supply) if simulated_days_supply < 30 else None,
        },
        "projection_curve": projection_curve,
    }


# =====================================================================
# 3. AI PREDICTION EXPLANATION (MongoDB Atlas)
# =====================================================================

@router.get("/prediction-explanations/{medicine_id}")
async def get_prediction_explanation(
    medicine_id: int,
    pharmacy_id: int | None = Query(default=None),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("pharmacy_owner", "admin", "state_admin", "STATE_ADMIN")),
):
    """
    Interpretable AI explanation breaking down why a medicine is predicted as Low, Medium,
    or High shortage risk, including contributing factor weights and actionable recommendations.
    """
    med = await db["medicines"].find_one({"id": medicine_id})
    if not med:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Medicine not found.")

    today = date.today()
    past_30d_str = (today - timedelta(days=30)).isoformat()
    near_exp_date = today + timedelta(days=45)
    lead_time = 3

    clean_pharm_id = _val(pharmacy_id)

    # Current Stock & near expiry stock
    stock_match = {
        "medicine_id": med.get("id"),
        "quantity": {"$gt": 0},
        "is_recalled": {"$ne": True},
    }
    if clean_pharm_id:
        stock_match["pharmacy_id"] = int(clean_pharm_id)

    batches = await db["medicine_batches"].find(stock_match).to_list(length=1000)
    current_stock = 0
    expiring_soon_stock = 0

    for b in batches:
        exp = _parse_date(b.get("expiry_date"))
        qty = b.get("quantity", 0)
        if exp and exp > today:
            current_stock += qty
            if exp <= near_exp_date:
                expiring_soon_stock += qty
        elif not exp:
            current_stock += qty

    # 30-day sales velocity
    sales_match = {
        "medicine_id": med.get("id"),
        "sale_date": {"$gte": past_30d_str},
    }
    if clean_pharm_id:
        sales_match["pharmacy_id"] = int(clean_pharm_id)

    pipeline = [
        {"$match": sales_match},
        {"$group": {"_id": None, "total_sales": {"$sum": "$quantity_sold"}}}
    ]
    agg_cur = await db["sales_history"].aggregate(pipeline)
    agg_res = await agg_cur.to_list(length=1)
    sales_30d = agg_res[0]["total_sales"] if agg_res else 0
    daily_sales = max(round(sales_30d / 30.0, 2), 1.0)

    days_of_supply = round(current_stock / daily_sales, 1) if daily_sales > 0 else 99.0

    # Determine risk level
    if days_of_supply <= 5 or current_stock == 0:
        risk_level = "High"
        summary_verdict = f"Critical shortage alert: Current stock will be fully depleted within {int(days_of_supply)} days based on active consumption."
    elif days_of_supply <= 14:
        risk_level = "Medium"
        summary_verdict = f"Moderate stock buffer: Inventory covers {int(days_of_supply)} days. Order placement recommended to prevent supplier delivery lapse."
    else:
        risk_level = "Low"
        summary_verdict = f"Stable stock position: Sufficient inventory covering {int(days_of_supply)} days of forecasted demand."

    factors = [
        {
            "name": "Inventory Depletion Rate (Burn Rate)",
            "weight_percent": 40,
            "impact": "Negative" if days_of_supply <= 7 else "Positive",
            "observation": f"Average sales rate of {daily_sales} units/day. Total 30-day consumption is {sales_30d} units.",
        },
        {
            "name": "Supplier Lead Time Buffer",
            "weight_percent": 25,
            "impact": "Negative" if days_of_supply <= lead_time * 2 else "Neutral",
            "observation": f"Standard restock lead time is {lead_time} days. Safety buffer requirement is {lead_time * 2} days of stock.",
        },
        {
            "name": "FEFO Expiry Depreciation",
            "weight_percent": 20,
            "impact": "Negative" if expiring_soon_stock > 0 else "Positive",
            "observation": f"{expiring_soon_stock} units are expiring within 45 days and may need to be written off or transferred.",
        },
        {
            "name": "Therapeutic Category Stability",
            "weight_percent": 15,
            "impact": "Neutral",
            "observation": f"Category '{med.get('category')}' exhibits regular baseline clinical prescription frequency.",
        },
    ]

    if risk_level == "High":
        recommendations = [
            f"Generate an immediate Purchase Order for at least {int(daily_sales * 25)} units.",
            "Initiate inter-pharmacy stock transfer from partner stores with surplus inventory.",
            "Activate customer restock subscription broadcast once replenishment arrives.",
        ]
    elif risk_level == "Medium":
        recommendations = [
            f"Schedule smart purchase order for {int(daily_sales * 15)} units within the next 48 hours.",
            "Monitor daily burn rate for unexpected spikes in local prescriptions.",
        ]
    else:
        recommendations = [
            "Current stock levels are optimal. No immediate purchase order required.",
            "Review FEFO batch expiries periodically to minimize write-offs.",
        ]

    return {
        "medicine_id": med.get("id"),
        "medicine_name": med.get("name"),
        "brand": med.get("brand"),
        "composition": med.get("composition"),
        "category": med.get("category"),
        "current_stock": current_stock,
        "daily_burn_rate": daily_sales,
        "days_of_supply": days_of_supply,
        "risk_level": risk_level,
        "summary_verdict": summary_verdict,
        "factors": factors,
        "recommendations": recommendations,
    }
