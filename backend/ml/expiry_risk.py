"""Expiry-waste risk per batch using FEFO (first-expiry-first-out) and forecast demand.
Never recommends selling expired medicine."""
from __future__ import annotations

NEVER_SELL = "Never sell expired medicine; remove it from stock for proper disposal as per regulations."


def assess_batch_expiry_risk(quantity: int, days_to_expiry: int, daily_demand: float, qty_ahead: int = 0) -> dict:
    """qty_ahead = units in batches of the same medicine that expire EARLIER (they are sold first)."""
    if days_to_expiry < 1:
        return {"days_to_expiry": days_to_expiry, "expected_sales_before_expiry": 0.0,
                "expected_unsold_qty": quantity, "unsold_ratio": 1.0, "risk_level": "Expired",
                "recommended_action": NEVER_SELL, "reasons": ["This batch has already expired."]}
    sales = max(0.0, daily_demand * days_to_expiry - qty_ahead)
    unsold = max(0.0, quantity - sales)
    ratio = unsold / quantity if quantity else 0.0
    reasons = [f"{days_to_expiry} days left; forecast demand is {daily_demand:.1f} units/day.",
               f"Expected sales of this batch before expiry: about {min(sales, quantity):.0f} of {quantity} units."]
    if qty_ahead:
        reasons.append(f"{qty_ahead} units of earlier-expiring batches will be sold first (FEFO).")
    if ratio >= 0.5:
        risk = "High"
        action = ("Contact the supplier about return/exchange, ask an approved nearby pharmacy about a compliant "
                  "transfer (needs approval), and avoid reordering this medicine for now.")
    elif ratio >= 0.2:
        risk = "Medium"
        action = "Sell this batch first (FEFO), pause new orders, and consider a compliant transfer if it stays slow."
    else:
        risk = "Low"
        action = "No action needed; keep selling oldest stock first."
    reasons.append(f"About {ratio:.0%} of this batch may remain unsold at expiry.")
    return {"days_to_expiry": days_to_expiry, "expected_sales_before_expiry": round(min(sales, quantity), 1),
            "expected_unsold_qty": int(round(unsold)), "unsold_ratio": round(ratio, 3), "risk_level": risk,
            "recommended_action": f"{action} {NEVER_SELL}", "reasons": reasons}
