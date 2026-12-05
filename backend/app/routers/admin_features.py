import re
import uuid
from datetime import date, datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.db.mongodb import get_mongo_db, MongoDBManager
from app.core.deps import require_roles, UserProxy
from app.services.audit_service import log_action

router = APIRouter(prefix="/api/admin", tags=["admin-features"])
admin_only = require_roles("admin", "state_admin", "STATE_ADMIN")


def _val(x):
    if hasattr(x, "default"):
        return x.default
    return x


class RecallCreateRequest(BaseModel):
    medicine_id: int
    batch_number: str = Field(min_length=1, max_length=60)
    reason: str = Field(min_length=5, max_length=300)
    severity: str = Field(pattern="^(Critical|High|Moderate)$")


# =====================================================================
# 1. MEDICINE SHORTAGE HEATMAP (MongoDB Atlas)
# =====================================================================

@router.get("/shortage-heatmap")
async def get_shortage_heatmap(
    medicine_id: int | None = Query(default=None),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(admin_only),
):
    clean_med_id = _val(medicine_id)
    today = date.today().isoformat()

    district_centroids = {
        "Bengaluru Urban": {"lat": 12.9716, "lng": 77.5946, "radius_km": 15},
        "Bengaluru Rural": {"lat": 13.2847, "lng": 77.5744, "radius_km": 25},
        "Mysuru": {"lat": 12.2958, "lng": 76.6394, "radius_km": 20},
        "Mangaluru": {"lat": 12.9141, "lng": 74.8560, "radius_km": 18},
        "Hubballi-Dharwad": {"lat": 15.3647, "lng": 75.1240, "radius_km": 20},
        "Belagavi": {"lat": 15.8497, "lng": 74.4977, "radius_km": 20},
        "Kalaburagi": {"lat": 17.3297, "lng": 76.8343, "radius_km": 22},
    }

    # Fetch approved pharmacies
    pharms_cursor = db["pharmacies"].find({"status": {"$in": ["approved", "verified"]}})
    pharmacies = []
    async for p in pharms_cursor:
        pharmacies.append(p)

    heatmap_zones = []

    for district_name, coords in district_centroids.items():
        pharms_in_dist = [
            p for p in pharmacies
            if (p.get("district") and district_name.lower() in p["district"].lower())
            or (p.get("city") and district_name.lower() in p["city"].lower())
            or (district_name == "Bengaluru Urban")
        ]

        if not pharms_in_dist and pharmacies:
            pharms_in_dist = pharmacies[:3]

        pharm_ids = [p["id"] for p in pharms_in_dist]

        batch_q = {
            "pharmacy_id": {"$in": pharm_ids},
            "quantity": {"$gt": 0},
            "expiry_date": {"$gt": today},
            "is_recalled": {"$ne": 1}
        }
        if clean_med_id:
            batch_q["medicine_id"] = clean_med_id

        batches_cursor = db["medicine_batches"].find(batch_q)
        total_stock = 0
        async for b in batches_cursor:
            total_stock += b.get("quantity", 0)

        if total_stock == 0:
            risk_level = "Critical"
            color = "#ef4444"
            fill_opacity = 0.55
            stock_status = "Severe Shortage: Zero active stock in network."
        elif total_stock < 50:
            risk_level = "High"
            color = "#f97316"
            fill_opacity = 0.45
            stock_status = f"High Shortage: Only {total_stock} units available."
        elif total_stock < 150:
            risk_level = "Moderate"
            color = "#eab308"
            fill_opacity = 0.35
            stock_status = f"Moderate Supply: {total_stock} units available."
        else:
            risk_level = "Adequate"
            color = "#10b981"
            fill_opacity = 0.25
            stock_status = f"Healthy Buffer: {total_stock} units in stock."

        heatmap_zones.append({
            "district": district_name,
            "district_name": district_name,
            "latitude": coords["lat"],
            "longitude": coords["lng"],
            "radius_km": coords["radius_km"],
            "pharmacies_count": len(pharms_in_dist),
            "pharmacy_count": len(pharms_in_dist),
            "total_available_stock": total_stock,
            "total_stock": total_stock,
            "risk_level": risk_level.lower(),
            "color": color,
            "fill_opacity": fill_opacity,
            "status_description": stock_status,
            "pharmacies": [
                {
                    "id": p["id"],
                    "name": p.get("name"),
                    "contact_phone": p.get("contact_phone"),
                    "address": p.get("address"),
                }
                for p in pharms_in_dist[:5]
            ],
        })

    total_network_stock = sum(z["total_available_stock"] for z in heatmap_zones)
    critical_zones_count = sum(1 for z in heatmap_zones if z["risk_level"] in ("critical", "high"))
    moderate_zones_count = sum(1 for z in heatmap_zones if z["risk_level"] == "moderate")
    safe_zones_count = sum(1 for z in heatmap_zones if z["risk_level"] in ("adequate", "safe"))

    return {
        "status": "success",
        "medicine_id": clean_med_id,
        "summary": {
            "total_zones": len(heatmap_zones),
            "critical_zones": critical_zones_count,
            "critical_districts": critical_zones_count,
            "moderate_districts": moderate_zones_count,
            "safe_districts": safe_zones_count,
            "total_stock_all_zones": total_network_stock,
            "overall_state_health": "Stable" if critical_zones_count <= 2 else "Action Required",
        },
        "zones": heatmap_zones,
        "districts": heatmap_zones,
    }


# =====================================================================
# 2. MEDICINE RECALL MONITORING (MongoDB Atlas)
# =====================================================================

@router.get("/recalls/medicines/{medicine_id}/batches")
async def list_medicine_batches_for_recall(
    medicine_id: int,
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(admin_only),
):
    med = await db["medicines"].find_one({"id": medicine_id})
    if not med:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Medicine not found.")

    active_recalls = await db["medicine_recalls"].find({
        "medicine_id": medicine_id,
        "status": "active",
    }).to_list(length=500)
    recalled_batch_numbers = {str(r.get("batch_number", "")).strip().upper() for r in active_recalls}
    has_all_recall = "ALL" in recalled_batch_numbers

    pharms = await db["pharmacies"].find({}).to_list(length=1000)
    pharms_map = {p.get("id"): p for p in pharms}

    batches = await db["medicine_batches"].find({"medicine_id": medicine_id}).sort("expiry_date", 1).to_list(length=1000)
    results = []
    for b in batches:
        ph = pharms_map.get(b.get("pharmacy_id"), {})
        bn = str(b.get("batch_number") or "").strip()
        is_recalled_flag = b.get("is_recalled") in (True, 1)
        has_active_recall = is_recalled_flag or has_all_recall or (bn.upper() in recalled_batch_numbers)
        results.append({
            "id": b.get("id"),
            "batch_number": bn,
            "pharmacy_id": b.get("pharmacy_id"),
            "pharmacy_name": ph.get("name") or f"Pharmacy #{b.get('pharmacy_id')}",
            "pharmacy_city": ph.get("city") or "",
            "quantity": int(b.get("quantity", 0)),
            "expiry_date": str(b.get("expiry_date") or ""),
            "manufacturer": b.get("manufacturer") or "",
            "is_recalled": is_recalled_flag,
            "has_active_recall": has_active_recall,
            "recall_reason": b.get("recall_reason"),
        })
    return results


@router.get("/recalls")
async def list_medicine_recalls(
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(admin_only),
):
    cursor = db["medicine_recalls"].find({}).sort("id", -1)
    results = []
    async for r in cursor:
        med = await db["medicines"].find_one({"id": r.get("medicine_id")})
        results.append({
            "id": r.get("id"),
            "recall_code": r.get("recall_code"),
            "medicine_id": r.get("medicine_id"),
            "medicine_name": med.get("name") if med else "Unknown",
            "brand": med.get("brand") if med else "",
            "composition": med.get("composition") if med else "",
            "batch_number": r.get("batch_number"),
            "reason": r.get("reason"),
            "severity": r.get("severity"),
            "status": r.get("status"),
            "affected_pharmacies_count": r.get("affected_pharmacies_count", 0),
            "affected_units_count": r.get("affected_units_count", 0),
            "created_at": r.get("created_at"),
        })

    return results


@router.post("/recalls", status_code=201)
async def issue_medicine_recall(
    data: RecallCreateRequest,
    db = Depends(get_mongo_db),
    admin: UserProxy = Depends(admin_only),
):
    med = await db["medicines"].find_one({"id": data.medicine_id})
    if not med:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Medicine not found.")

    clean_batch = data.batch_number.strip()
    if not clean_batch:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Batch number is required.")

    # Prevent duplicate active recall orders for the same medicine + batch
    existing_active = await db["medicine_recalls"].find_one({
        "medicine_id": med["id"],
        "status": "active",
        "batch_number": {"$regex": f"^{re.escape(clean_batch)}$", "$options": "i"},
    })
    if existing_active:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"An active recall order ({existing_active.get('recall_code')}) already exists for {med['name']} batch '{clean_batch}'.",
        )

    recall_code = f"RC-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:4].upper()}"

    batch_q = {"medicine_id": med["id"]}
    if clean_batch.upper() != "ALL":
        batch_q["batch_number"] = {"$regex": f"^{re.escape(clean_batch)}$", "$options": "i"}

    matching_batches_cursor = db["medicine_batches"].find(batch_q)
    affected_pharmacy_ids = set()
    total_recalled_units = 0

    async for b in matching_batches_cursor:
        affected_pharmacy_ids.add(b.get("pharmacy_id"))
        total_recalled_units += b.get("quantity", 0)

    # Mark recalled in MongoDB Atlas (boolean True so all queries match cleanly)
    await db["medicine_batches"].update_many(
        batch_q,
        {"$set": {
            "is_recalled": True,
            "recall_reason": f"[{data.severity}] {data.reason}"
        }}
    )

    next_recall_id = await MongoDBManager.get_next_id("medicine_recalls")
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    recall_rec = {
        "id": next_recall_id,
        "recall_code": recall_code,
        "medicine_id": med["id"],
        "batch_number": clean_batch,
        "reason": data.reason.strip(),
        "severity": data.severity,
        "status": "active",
        "issued_by_id": admin.id,
        "affected_pharmacies_count": len(affected_pharmacy_ids),
        "affected_units_count": total_recalled_units,
        "created_at": now_str,
    }
    await db["medicine_recalls"].insert_one(recall_rec)

    # Broadcast urgent alerts to every affected pharmacy owner
    for ph_id in affected_pharmacy_ids:
        ph = await db["pharmacies"].find_one({"id": ph_id})
        if ph and ph.get("owner_id"):
            notif_id = await MongoDBManager.get_next_id("notifications")
            await db["notifications"].insert_one({
                "id": notif_id,
                "user_id": ph["owner_id"],
                "panel": "pharmacy",
                "category": "recall",
                "title": f"🚨 URGENT MEDICINE RECALL: {med['name']} (#{clean_batch})",
                "message": (
                    f"State Drugs Control has issued an official {data.severity} recall for {med['name']} "
                    f"(Batch #{clean_batch}). Reason: {data.reason}. This stock is blocked from public search and sales immediately. Quarantine stock at once."
                ),
                "link_url": "/pharmacy/inventory",
                "is_read": 0,
                "email_sent": 0,
                "created_at": now_str,
            })

    await log_action(
        db,
        admin.id,
        "issue_medicine_recall",
        "medicine_recall",
        next_recall_id,
        {"code": recall_code, "severity": data.severity, "units": total_recalled_units},
    )

    return {
        "status": "success",
        "message": f"Recall order #{recall_code} issued successfully. {len(affected_pharmacy_ids)} pharmacies notified and {total_recalled_units} units quarantined.",
        "recall_code": recall_code,
        "affected_pharmacies_count": len(affected_pharmacy_ids),
        "affected_units_count": total_recalled_units,
    }


# =====================================================================
# 3. REGIONAL SUPPLY ANALYSIS (MongoDB Atlas)
# =====================================================================

@router.get("/regional-supply")
async def get_regional_supply_analysis(
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(admin_only),
):
    today = date.today().isoformat()
    past_30d = (date.today() - timedelta(days=30)).isoformat()

    districts = [
        "Bengaluru Urban",
        "Bengaluru Rural",
        "Mysuru",
        "Mangaluru",
        "Hubballi-Dharwad",
        "Belagavi",
        "Kalaburagi",
    ]

    regional_reports = []

    for dist in districts:
        pharms_cursor = db["pharmacies"].find({
            "status": {"$in": ["approved", "verified"]},
            "$or": [
                {"district": {"$regex": dist, "$options": "i"}},
                {"city": {"$regex": dist, "$options": "i"}},
            ]
        })
        pharms = []
        async for p in pharms_cursor:
            pharms.append(p)

        if not pharms:
            first_pharms = db["pharmacies"].find({"status": {"$in": ["approved", "verified"]}}).limit(2)
            async for p in first_pharms:
                pharms.append(p)

        pharm_ids = [p["id"] for p in pharms]

        total_stock = 0
        total_30d_sales = 0

        if pharm_ids:
            batches_cursor = db["medicine_batches"].find({
                "pharmacy_id": {"$in": pharm_ids},
                "quantity": {"$gt": 0},
                "expiry_date": {"$gt": today},
                "is_recalled": {"$ne": 1}
            })
            async for b in batches_cursor:
                total_stock += b.get("quantity", 0)

            sales_cursor = db["sales_history"].find({
                "pharmacy_id": {"$in": pharm_ids},
                "sale_date": {"$gte": past_30d}
            })
            async for s in sales_cursor:
                total_30d_sales += s.get("quantity_sold", 0)

        daily_consumption = max(round(total_30d_sales / 30.0, 1), 5.0)
        days_of_supply = round(total_stock / daily_consumption, 1)

        if days_of_supply < 7:
            status_balance = "Severe Deficit"
            balance_color = "red"
        elif days_of_supply < 15:
            status_balance = "Moderate Deficit"
            balance_color = "amber"
        elif days_of_supply > 45:
            status_balance = "Surplus"
            balance_color = "blue"
        else:
            status_balance = "Equilibrium / Balanced"
            balance_color = "green"

        regional_reports.append({
            "region": dist,
            "pharmacies_count": len(pharms),
            "total_inventory_stock": total_stock,
            "monthly_consumption": total_30d_sales,
            "daily_consumption_rate": daily_consumption,
            "days_of_supply": days_of_supply,
            "supply_status": status_balance,
            "status_color": balance_color,
            "recommended_inflow_units": max(0, int(daily_consumption * 30 - total_stock)),
        })

    return {
        "status": "success",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "total_regions": len(regional_reports),
        "reports": regional_reports,
    }
