"""Shortage (stock-out) risk from current stock, forecast demand and supplier lead time."""
from __future__ import annotations

import math


def assess_shortage(current_stock: int, daily_demand: float, std_daily: float, lead_time_days: int,
                    forecast_limited: bool = False, review_days: int = 14, z: float = 1.65) -> dict:
    reasons = []
    if daily_demand < 0.05:
        return {"risk_level": "Low", "days_of_cover": None, "demand_during_lead_time": 0.0, "safety_stock": 0,
                "recommended_reorder_qty": 0, "reasons": ["Almost no recent demand, so a stock-out is unlikely."]}
    cover = current_stock / daily_demand
    lead_demand = daily_demand * lead_time_days
    safety = z * std_daily * math.sqrt(max(lead_time_days, 1))        # ~95% service level
    if cover < lead_time_days:
        risk = "High"
        reasons.append("Stock is expected to run out BEFORE a new order can arrive.")
    elif cover < lead_time_days + 7:
        risk = "Medium"
        reasons.append("Stock will last only a few days longer than the supplier lead time.")
    else:
        risk = "Low"
        reasons.append("Stock comfortably covers the supplier lead time.")
    reasons += [f"Usable stock {current_stock} units covers about {cover:.1f} days at {daily_demand:.1f} units/day.",
                f"Supplier lead time is {lead_time_days} days; expected demand in that time is {lead_demand:.0f} units."]
    if forecast_limited:
        reasons.append("Forecast is based on limited history, so treat this estimate with extra caution.")
    reorder = max(0, math.ceil(daily_demand * (lead_time_days + review_days) + safety - current_stock))
    if reorder:
        reasons.append(f"Suggested order: demand for lead time + {review_days} review days + safety stock "
                       f"({math.ceil(safety)} units) minus current stock.")
    return {"risk_level": risk, "days_of_cover": round(cover, 1), "demand_during_lead_time": round(lead_demand, 1),
            "safety_stock": math.ceil(safety), "recommended_reorder_qty": reorder, "reasons": reasons}
