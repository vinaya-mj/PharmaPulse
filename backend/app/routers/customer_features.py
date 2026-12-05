import json
import uuid
import re
from datetime import datetime, timedelta, timezone, date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.db.mongodb import get_mongo_db, MongoDBManager
from app.core.deps import get_my_pharmacy, require_roles, UserProxy
from app.services.audit_service import log_action
from app.services.geo import haversine_km

router = APIRouter(tags=["customer-features"])


class RestockSubscribeRequest(BaseModel):
    medicine_id: int


class ReserveQRRequest(BaseModel):
    pharmacy_id: int
    medicine_id: int
    quantity: int = Field(gt=0, le=100)
    customer_notes: str | None = None


# =====================================================================
# 1. MEDICINE RESTOCK NOTIFICATION (MongoDB Atlas)
# =====================================================================

@router.post("/api/customer/restock-subscriptions", status_code=201)
async def subscribe_restock(
    data: RestockSubscribeRequest,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    med = await db["medicines"].find_one({"id": data.medicine_id})
    if not med:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Medicine not found")

    existing = await db["restock_subscriptions"].find_one({
        "customer_id": user.id,
        "medicine_id": med["id"],
        "is_active": True,
    })
    if existing:
        return {
            "status": "already_subscribed",
            "message": f"You are already subscribed to restock notifications for '{med['name']}'.",
            "subscription_id": existing.get("id"),
        }

    next_id = await MongoDBManager.get_next_id("restock_subscriptions")
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    sub = {
        "id": next_id,
        "customer_id": user.id,
        "medicine_id": med["id"],
        "is_active": True,
        "created_at": now_str,
    }
    await db["restock_subscriptions"].insert_one(sub)
    await log_action(db, user.id, "subscribe_restock", "restock_subscription", next_id)

    return {
        "status": "success",
        "message": f"Restock alert activated! You will receive an immediate notification when '{med['name']}' is restocked.",
        "subscription": {
            "id": next_id,
            "medicine_id": med["id"],
            "medicine_name": med["name"],
            "created_at": now_str,
        },
    }


@router.get("/api/customer/restock-subscriptions")
async def list_restock_subscriptions(
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    today = date.today().isoformat()
    subs_cursor = db["restock_subscriptions"].find({"customer_id": user.id}).sort("id", -1)
    subs = []
    med_ids = set()
    async for s in subs_cursor:
        subs.append(s)
        med_ids.add(s["medicine_id"])

    meds_cursor = db["medicines"].find({"id": {"$in": list(med_ids)}})
    med_map = {}
    async for m in meds_cursor:
        med_map[m["id"]] = m

    approved_pharms = await db["pharmacies"].distinct("id", {"status": {"$in": ["verified", "approved"]}})

    items = []
    for sub in subs:
        med = med_map.get(sub["medicine_id"], {})
        # Total stock in approved pharmacies
        batches_cursor = db["medicine_batches"].find({
            "medicine_id": sub["medicine_id"],
            "quantity": {"$gt": 0},
            "expiry_date": {"$gt": today},
            "is_recalled": {"$ne": 1},
            "pharmacy_id": {"$in": approved_pharms}
        })
        total_stock = 0
        async for b in batches_cursor:
            total_stock += b.get("quantity", 0)

        items.append({
            "id": sub.get("id"),
            "medicine_id": sub.get("medicine_id"),
            "medicine_name": med.get("name", "Unknown"),
            "brand": med.get("brand", ""),
            "composition": med.get("composition", ""),
            "strength": med.get("strength", ""),
            "category": med.get("category", ""),
            "is_active": bool(sub.get("is_active", True)),
            "notified_at": sub.get("notified_at"),
            "created_at": sub.get("created_at"),
            "current_network_stock": total_stock,
            "is_in_stock": total_stock > 0,
        })

    return items


@router.delete("/api/customer/restock-subscriptions/{sub_id}")
async def delete_restock_subscription(
    sub_id: int,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    sub = await db["restock_subscriptions"].find_one({"id": sub_id})
    if not sub or sub.get("customer_id") != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Subscription not found")

    await db["restock_subscriptions"].update_one(
        {"id": sub_id},
        {"$set": {"is_active": False}}
    )
    return {"status": "success", "message": "Restock subscription cancelled."}


# =====================================================================
# 2. QR MEDICINE RESERVATION (MongoDB Atlas)
# =====================================================================

@router.post("/api/requests/reserve-qr", status_code=201)
async def reserve_medicine_qr(
    data: ReserveQRRequest,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    pharmacy = await db["pharmacies"].find_one({"id": data.pharmacy_id})
    medicine = await db["medicines"].find_one({"id": data.medicine_id})
    today = date.today().isoformat()

    if not pharmacy or pharmacy.get("status") not in ("verified", "approved"):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Verified pharmacy not found.")
    if not medicine:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Medicine not found.")

    # Find earliest expiring active batch in this pharmacy
    batch = await db["medicine_batches"].find_one(
        {
            "pharmacy_id": pharmacy["id"],
            "medicine_id": medicine["id"],
            "quantity": {"$gte": data.quantity},
            "expiry_date": {"$gt": today},
            "is_recalled": {"$ne": 1},
        },
        sort=[("expiry_date", 1)]
    )

    if not batch:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Insufficient stock for {medicine['name']} at {pharmacy['name']}. Please select another pharmacy or lower quantity.",
        )

    res_code = f"PP-RES-{uuid.uuid4().hex[:8].upper()}"
    expires_at = datetime.now(timezone.utc) + timedelta(hours=48)
    unit_price = float(batch.get("selling_price", 0.0))
    total_price = round(unit_price * data.quantity, 2)
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    qr_payload = {
        "app": "PharmaPulse",
        "type": "MEDICINE_RESERVATION",
        "code": res_code,
        "pharmacy_id": pharmacy["id"],
        "pharmacy_name": pharmacy.get("name"),
        "medicine_id": medicine["id"],
        "medicine_name": medicine.get("name"),
        "strength": medicine.get("strength"),
        "quantity": data.quantity,
        "unit_price": unit_price,
        "total_price": total_price,
        "expires_at": expires_at.isoformat(),
        "customer_id": user.id,
        "customer_name": user.full_name,
    }

    next_req_id = await MongoDBManager.get_next_id("customer_requests")
    req = {
        "id": next_req_id,
        "customer_id": user.id,
        "pharmacy_id": pharmacy["id"],
        "medicine_id": medicine["id"],
        "quantity": data.quantity,
        "status": "pending",
        "reservation_code": res_code,
        "qr_data": json.dumps(qr_payload),
        "unit_price": unit_price,
        "total_price": total_price,
        "expires_at": expires_at.isoformat(),
        "pharmacy_note": data.customer_notes,
        "created_at": now_str,
    }
    await db["customer_requests"].insert_one(req)

    # Notify pharmacy owner
    if pharmacy.get("owner_id"):
        notif_id = await MongoDBManager.get_next_id("notifications")
        await db["notifications"].insert_one({
            "id": notif_id,
            "user_id": pharmacy["owner_id"],
            "panel": "pharmacy",
            "category": "customer_request",
            "title": f"New QR Medicine Reservation: {res_code}",
            "message": f"Customer {user.full_name} has reserved {data.quantity} units of {medicine['name']}. Hold active until {expires_at.strftime('%Y-%m-%d %H:%M UTC')}.",
            "link_url": "/pharmacy/requests",
            "is_read": 0,
            "created_at": now_str,
        })

    await log_action(db, user.id, "create_qr_reservation", "customer_request", next_req_id, {"code": res_code})

    return {
        "status": "success",
        "message": f"Medicine reserved! Your QR code is valid for 48 hours at {pharmacy['name']}.",
        "reservation": {
            "id": next_req_id,
            "code": res_code,
            "reservation_code": res_code,
            "status": req["status"],
            "qr_data": req["qr_data"],
            "medicine_name": medicine["name"],
            "pharmacy_name": pharmacy["name"],
            "quantity": data.quantity,
            "unit_price": unit_price,
            "total_price": total_price,
            "expires_at": expires_at.isoformat(),
            "created_at": now_str,
        },
    }


@router.get("/api/requests/verify-qr/{code}")
async def verify_reservation_qr(
    code: str,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("pharmacy_owner", "admin", "customer")),
):
    clean_code = code.strip().upper()
    req = await db["customer_requests"].find_one({"reservation_code": clean_code})
    if not req:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Reservation code '{clean_code}' not found.")

    if user.role == "pharmacy_owner":
        owner_pharm = await db["pharmacies"].find_one({"owner_id": user.id})
        if not owner_pharm or owner_pharm["id"] != req["pharmacy_id"]:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "You are not authorized to process reservations for another pharmacy.")

    med = await db["medicines"].find_one({"id": req["medicine_id"]})
    pharm = await db["pharmacies"].find_one({"id": req["pharmacy_id"]})
    cust = await db["users"].find_one({"id": req["customer_id"]})

    is_expired = False
    if req.get("expires_at") and req.get("status") == "pending":
        now = datetime.now(timezone.utc)
        exp_str = req["expires_at"]
        exp = datetime.fromisoformat(exp_str) if isinstance(exp_str, str) else exp_str
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if now > exp:
            is_expired = True

    return {
        "status": "valid" if not is_expired and req.get("status") in ("pending", "confirmed") else req.get("status"),
        "reservation_code": req.get("reservation_code"),
        "request_id": req.get("id"),
        "current_status": req.get("status"),
        "is_expired": is_expired,
        "medicine": {
            "id": med.get("id") if med else None,
            "name": med.get("name") if med else "Unknown",
            "brand": med.get("brand") if med else "",
            "strength": med.get("strength") if med else "",
            "requires_prescription": bool(med.get("requires_prescription", True)) if med else True,
        },
        "pharmacy": {
            "id": pharm.get("id") if pharm else None,
            "name": pharm.get("name") if pharm else "",
            "address": pharm.get("address") if pharm else "",
        },
        "customer": {
            "full_name": cust.get("full_name") if cust else "Patient",
            "phone": cust.get("phone") if cust else "",
        },
        "quantity": req.get("quantity"),
        "unit_price": req.get("unit_price"),
        "total_price": req.get("total_price"),
        "qr_data": req.get("qr_data"),
        "expires_at": req.get("expires_at"),
        "collected_at": req.get("collected_at"),
        "created_at": req.get("created_at"),
    }


@router.post("/api/requests/collect-qr/{code}")
async def collect_reservation_qr(
    code: str,
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    clean_code = code.strip().upper()
    req = await db["customer_requests"].find_one({
        "reservation_code": clean_code,
        "pharmacy_id": ph.get("id"),
    })
    if not req:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Reservation code '{clean_code}' not found for your pharmacy.")

    if req.get("status") == "collected":
        raise HTTPException(status.HTTP_409_CONFLICT, f"Reservation '{clean_code}' has already been collected and dispensed.")
    if req.get("status") == "cancelled":
        raise HTTPException(status.HTTP_409_CONFLICT, f"Reservation '{clean_code}' is cancelled.")

    now = datetime.now(timezone.utc)
    if req.get("expires_at"):
        exp_str = req["expires_at"]
        exp = datetime.fromisoformat(exp_str) if isinstance(exp_str, str) else exp_str
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if now > exp:
            raise HTTPException(status.HTTP_410_GONE, "This reservation has expired.")

    today = date.today().isoformat()
    # Deduct inventory stock from active batch
    batch = await db["medicine_batches"].find_one({
        "pharmacy_id": ph.get("id"),
        "medicine_id": req.get("medicine_id"),
        "quantity": {"$gte": req.get("quantity", 0)},
        "expiry_date": {"$gt": today},
        "is_recalled": {"$ne": 1},
    }, sort=[("expiry_date", 1)])

    if not batch:
        batch = await db["medicine_batches"].find_one({
            "pharmacy_id": ph.get("id"),
            "medicine_id": req.get("medicine_id"),
        }, sort=[("expiry_date", 1)])

    now_str = now.strftime("%Y-%m-%d %H:%M:%S.%f")
    if batch:
        rem_qty = max(0, batch.get("quantity", 0) - req.get("quantity", 0))
        await db["medicine_batches"].update_one(
            {"id": batch["id"]},
            {"$set": {"quantity": rem_qty, "updated_at": now_str}}
        )
        txn_id = await MongoDBManager.get_next_id("inventory_transactions")
        await db["inventory_transactions"].insert_one({
            "id": txn_id,
            "batch_id": batch["id"],
            "pharmacy_id": ph.get("id"),
            "txn_type": "sale",
            "quantity_change": -req.get("quantity", 0),
            "note": f"Dispensed via QR Reservation #{clean_code}",
            "created_by": ph.get("owner_id"),
            "created_at": now_str,
        })

    await db["customer_requests"].update_one(
        {"id": req["id"]},
        {"$set": {"status": "collected", "collected_at": now_str}}
    )

    # Notify customer of successful fulfillment
    med = await db["medicines"].find_one({"id": req.get("medicine_id")})
    med_name = med.get("name") if med else "Medicine"
    notif_id = await MongoDBManager.get_next_id("notifications")
    await db["notifications"].insert_one({
        "id": notif_id,
        "user_id": req.get("customer_id"),
        "panel": "customer",
        "category": "order",
        "title": "Medicine Reservation Collected! 🎉",
        "message": f"Your reservation for {req.get('quantity')}x {med_name} (Code: {clean_code}) was successfully collected and dispensed at {ph.get('name')}.",
        "link_url": "/my-requests",
        "is_read": 0,
        "created_at": now_str,
    })

    await log_action(db, ph.get("owner_id"), "collect_qr_reservation", "customer_request", req["id"], {"code": clean_code})

    return {
        "status": "success",
        "message": f"Reservation #{clean_code} successfully collected and dispensed. Inventory updated.",
        "reservation_code": clean_code,
        "collected_at": now_str,
        "quantity": req.get("quantity"),
        "remaining_batch_stock": rem_qty if batch else 0,
    }


# =====================================================================
# 3. GENERIC MEDICINE ALTERNATIVE FINDER (MongoDB Atlas)
# =====================================================================

@router.get("/api/search/alternatives/{medicine_id}")
async def get_generic_alternatives(
    medicine_id: int,
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("customer", "admin", "pharmacy_owner")),
):
    target = await db["medicines"].find_one({"id": medicine_id})
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Target medicine not found.")

    today = date.today().isoformat()
    raw_comp = target.get("composition") or ""
    tokens = [re.escape(t.strip().lower()) for t in raw_comp.replace("+", " ").replace(",", " ").split() if len(t.strip()) > 3]

    candidate_filter = {"id": {"$ne": target["id"]}}
    if tokens:
        candidate_filter["$or"] = [{"composition": {"$regex": tok, "$options": "i"}} for tok in tokens[:3]]

    candidates_cursor = db["medicines"].find(candidate_filter).limit(20)
    candidate_meds = []
    cand_ids = []
    async for m in candidates_cursor:
        candidate_meds.append(m)
        cand_ids.append(m["id"])

    # Approved pharmacies
    approved_pharms_cursor = db["pharmacies"].find({"status": {"$in": ["verified", "approved"]}})
    pharms_map = {}
    async for p in approved_pharms_cursor:
        pharms_map[p["id"]] = p

    # Target price & stock
    target_batches_cursor = db["medicine_batches"].find({
        "medicine_id": target["id"],
        "quantity": {"$gt": 0},
        "expiry_date": {"$gt": today},
        "is_recalled": {"$ne": 1},
        "pharmacy_id": {"$in": list(pharms_map.keys())}
    })
    target_prices = []
    target_stock = 0
    async for tb in target_batches_cursor:
        target_prices.append(tb.get("selling_price", 0.0))
        target_stock += tb.get("quantity", 0)

    target_min_price = min(target_prices) if target_prices else None

    # Candidate batches
    cand_batches_cursor = db["medicine_batches"].find({
        "medicine_id": {"$in": cand_ids},
        "quantity": {"$gt": 0},
        "expiry_date": {"$gt": today},
        "is_recalled": {"$ne": 1},
        "pharmacy_id": {"$in": list(pharms_map.keys())}
    })
    cand_batch_map = {}
    async for cb in cand_batches_cursor:
        cand_batch_map.setdefault(cb["medicine_id"], []).append(cb)

    alternatives_out = []
    for alt in candidate_meds:
        alt_batches = cand_batch_map.get(alt["id"], [])
        alt_stock = sum(b.get("quantity", 0) for b in alt_batches)
        alt_prices = [b.get("selling_price", 0.0) for b in alt_batches]
        alt_min_price = min(alt_prices) if alt_prices else None

        savings_percent = None
        if target_min_price and alt_min_price and target_min_price > 0:
            savings_percent = round(((target_min_price - alt_min_price) / target_min_price) * 100, 1)

        pharm_list = []
        for b in alt_batches[:4]:
            p = pharms_map.get(b.get("pharmacy_id"), {})
            dist = haversine_km(lat, lng, p.get("latitude"), p.get("longitude")) if lat and lng else None
            pharm_list.append({
                "pharmacy_id": p.get("id"),
                "name": p.get("name"),
                "address": p.get("address"),
                "contact_phone": p.get("contact_phone"),
                "distance_km": dist,
                "price": b.get("selling_price"),
                "stock": b.get("quantity"),
                "expiry": str(b.get("expiry_date", ""))[:10],
            })

        alternatives_out.append({
            "id": alt["id"],
            "name": alt["name"],
            "brand": alt.get("brand"),
            "composition": alt.get("composition"),
            "category": alt.get("category"),
            "strength": alt.get("strength"),
            "requires_prescription": bool(alt.get("requires_prescription", False)),
            "total_stock": alt_stock,
            "in_stock": alt_stock > 0,
            "min_price": alt_min_price,
            "target_min_price": target_min_price,
            "savings_percent": savings_percent if savings_percent and savings_percent > 0 else 0,
            "is_cheaper": bool(savings_percent and savings_percent > 0),
            "pharmacies": pharm_list,
        })

    alternatives_out.sort(key=lambda a: (not a["in_stock"], -a["savings_percent"]))

    return {
        "target_medicine": {
            "id": target["id"],
            "name": target["name"],
            "brand": target.get("brand"),
            "composition": target.get("composition"),
            "strength": target.get("strength"),
            "category": target.get("category"),
            "requires_prescription": bool(target.get("requires_prescription", False)),
            "min_price": target_min_price,
            "total_stock": target_stock,
        },
        "alternatives_count": len(alternatives_out),
        "alternatives": alternatives_out,
        "clinical_disclaimer": (
            "IMPORTANT CLINICAL NOTICE: Medicine substitution must be evaluated and confirmed by a licensed "
            "pharmacist or registered medical practitioner. Although generic alternatives contain matching "
            "active ingredients, excipients, release profiles, and manufacturer quality standards may vary."
        ),
    }


async def trigger_restock_notifications(db, medicine_id: int, pharmacy_id: int) -> int:
    med = await db["medicines"].find_one({"id": medicine_id})
    ph = await db["pharmacies"].find_one({"id": pharmacy_id})
    if not med or not ph:
        return 0

    subs_cursor = db["restock_subscriptions"].find({"medicine_id": medicine_id, "is_active": True})
    notified = 0
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    async for s in subs_cursor:
        notif_id = await MongoDBManager.get_next_id("notifications")
        await db["notifications"].insert_one({
            "id": notif_id,
            "user_id": s["customer_id"],
            "panel": "customer",
            "category": "availability",
            "title": f"Restock Alert: {med['name']} Available!",
            "message": f"'{med['name']}' ({med.get('strength') or ''}) has just been restocked at {ph.get('name')} ({ph.get('city') or ''}). You can now reserve or purchase it.",
            "link_url": "/search",
            "is_read": 0,
            "created_at": now_str,
        })
        await db["restock_subscriptions"].update_one(
            {"id": s["id"]},
            {"$set": {"notified_at": now_str, "is_active": False}}
        )
        notified += 1

    return notified


# =====================================================================
# 4. CUSTOMER SETTINGS & PRIVACY PREFERENCES (MongoDB Atlas)
# =====================================================================

class CustomerNotificationPrefs(BaseModel):
    medicine_availability: bool = True
    prescription_updates: bool = True
    recall_alerts: bool = True
    account_notifications: bool = True


class CustomerDisplayPrefs(BaseModel):
    language: str = Field(default="en", max_length=10)
    location_city: str = Field(default="Bengaluru", max_length=100)
    search_radius_km: int = Field(default=10, ge=1, le=100)
    date_format: str = Field(default="DD/MM/YYYY", pattern="^(DD/MM/YYYY|MM/DD/YYYY|YYYY-MM-DD)$")
    in_app_alerts: bool = True
    sms_alerts: bool = False


class CustomerPrivacyPrefs(BaseModel):
    profile_visibility: str = Field(default="private", pattern="^(private|pharmacies_only)$")
    share_location_for_search: bool = True


class CustomerSecurityPrefs(BaseModel):
    session_timeout_minutes: int = Field(default=60, ge=15, le=480)


class CustomerSettingsPayload(BaseModel):
    notifications: CustomerNotificationPrefs = CustomerNotificationPrefs()
    preferences: CustomerDisplayPrefs = CustomerDisplayPrefs()
    privacy: CustomerPrivacyPrefs = CustomerPrivacyPrefs()
    security: CustomerSecurityPrefs = CustomerSecurityPrefs()


def _default_customer_settings() -> dict:
    return {
        "notifications": CustomerNotificationPrefs().model_dump(),
        "preferences": CustomerDisplayPrefs().model_dump(),
        "privacy": {**CustomerPrivacyPrefs().model_dump(), "deletion_requested": False, "deletion_requested_at": None},
        "security": CustomerSecurityPrefs().model_dump(),
    }


@router.get("/api/customer/settings")
async def get_customer_settings(
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    doc = await db["customer_settings"].find_one({"user_id": user.id})
    defaults = _default_customer_settings()
    if not doc:
        return defaults
    return {
        "notifications": {**defaults["notifications"], **(doc.get("notifications") or {})},
        "preferences": {**defaults["preferences"], **(doc.get("preferences") or {})},
        "privacy": {**defaults["privacy"], **(doc.get("privacy") or {})},
        "security": {**defaults["security"], **(doc.get("security") or {})},
    }


@router.put("/api/customer/settings")
async def update_customer_settings(
    data: CustomerSettingsPayload,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    existing = await db["customer_settings"].find_one({"user_id": user.id}) or {}
    existing_priv = existing.get("privacy") or {}
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    payload = {
        "user_id": user.id,
        "notifications": data.notifications.model_dump(),
        "preferences": data.preferences.model_dump(),
        "privacy": {
            **data.privacy.model_dump(),
            "deletion_requested": bool(existing_priv.get("deletion_requested", False)),
            "deletion_requested_at": existing_priv.get("deletion_requested_at"),
        },
        "security": data.security.model_dump(),
        "updated_at": now_str,
    }
    await db["customer_settings"].update_one({"user_id": user.id}, {"$set": payload}, upsert=True)
    await log_action(db, user.id, "update_customer_settings", "customer_settings", user.id)
    return {
        "notifications": payload["notifications"],
        "preferences": payload["preferences"],
        "privacy": payload["privacy"],
        "security": payload["security"],
    }


@router.post("/api/customer/account-deletion-request")
async def request_customer_account_deletion(
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    existing = await db["customer_settings"].find_one({"user_id": user.id}) or {}
    defaults = _default_customer_settings()
    priv = {**defaults["privacy"], **(existing.get("privacy") or {}), "deletion_requested": True, "deletion_requested_at": now_str}
    await db["customer_settings"].update_one(
        {"user_id": user.id},
        {"$set": {"user_id": user.id, "privacy": priv, "updated_at": now_str}},
        upsert=True,
    )
    await log_action(db, user.id, "request_account_deletion", "user", user.id)
    return {"status": "submitted", "deletion_requested": True, "deletion_requested_at": now_str}
