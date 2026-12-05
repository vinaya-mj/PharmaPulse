from datetime import date, datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from app.core.deps import get_my_pharmacy, require_roles, UserProxy
from app.db.mongodb import get_mongo_db, MongoDBManager
from app.services.audit_service import log_action
from app.services.expiry_service import days_remaining
from app.services.geo import haversine_km
from app.services.notification_service import create_notification

router = APIRouter(prefix="/api/transfers", tags=["stock-coordination"])


class TransferActionIn(BaseModel):
    action: str = Field(pattern="^(sender_approve|sender_reject|receiver_approve|receiver_reject|compliance_confirm)$")
    note: str | None = None


class ManualTransferCreate(BaseModel):
    to_pharmacy_id: int
    batch_id: int
    quantity: int = Field(gt=0)


def _parse_date(d) -> date:
    if isinstance(d, date):
        return d
    if isinstance(d, datetime):
        return d.date()
    if isinstance(d, str):
        return date.fromisoformat(d.split("T")[0])
    return date.today()


async def _format_transfer(r: dict, db) -> dict:
    sender = await db["pharmacies"].find_one({"id": r.get("from_pharmacy_id")})
    receiver = await db["pharmacies"].find_one({"id": r.get("to_pharmacy_id")})
    batch = await db["medicine_batches"].find_one({"id": r.get("batch_id")})
    med = await db["medicines"].find_one({"id": batch.get("medicine_id")}) if batch else None

    batch_exp = _parse_date(batch.get("expiry_date")) if batch else None

    return {
        "id": r.get("id"),
        "from_pharmacy": {
            "id": sender.get("id"),
            "name": sender.get("name"),
            "city": sender.get("city"),
            "phone": sender.get("contact_phone"),
            "address": sender.get("address")
        } if sender else None,
        "to_pharmacy": {
            "id": receiver.get("id"),
            "name": receiver.get("name"),
            "city": receiver.get("city"),
            "phone": receiver.get("contact_phone"),
            "address": receiver.get("address")
        } if receiver else None,
        "medicine": {
            "id": med.get("id"),
            "name": med.get("name"),
            "brand": med.get("brand"),
            "strength": med.get("strength"),
            "category": med.get("category"),
            "cold_chain": bool(med.get("cold_chain", False)),
            "transferable": bool(med.get("transferable", True))
        } if med else None,
        "batch_number": batch.get("batch_number") if batch else None,
        "expiry_date": batch_exp.isoformat() if batch_exp else None,
        "days_to_expiry": days_remaining(batch_exp) if batch_exp else 0,
        "quantity": r.get("quantity"),
        "distance_km": r.get("distance_km"),
        "status": r.get("status"),
        "compliance_confirmed": bool(r.get("compliance_confirmed", False)),
        "history": r.get("history") or [],
        "created_at": r.get("created_at")
    }


@router.get("/recommendations")
async def get_coordination_recommendations(
    max_distance_km: float = Query(50.0, ge=1.0, le=500.0),
    min_days_shelf_life: int = Query(45, ge=30, le=365),
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy)
):
    today = date.today().isoformat()
    my_pid = ph.get("id")

    all_verified_cursor = db["pharmacies"].find({"status": {"$in": ["verified", "approved"]}, "id": {"$ne": my_pid}})
    all_verified = []
    async for p in all_verified_cursor:
        all_verified.append(p)

    my_batches_cursor = db["medicine_batches"].find({"pharmacy_id": my_pid, "quantity": {"$gt": 20}})
    recommendations = []

    async for b in my_batches_cursor:
        exp_d = _parse_date(b.get("expiry_date"))
        d_rem = days_remaining(exp_d)
        if d_rem < min_days_shelf_life:
            continue

        med = await db["medicines"].find_one({"id": b.get("medicine_id")})
        if not med or not med.get("transferable", 1):
            continue

        for other in all_verified:
            dist = haversine_km(ph.get("latitude"), ph.get("longitude"), other.get("latitude"), other.get("longitude"))
            if dist is None or dist > max_distance_km:
                continue

            # What is other pharmacy's usable stock for this medicine?
            other_batches_cursor = db["medicine_batches"].find({
                "pharmacy_id": other.get("id"),
                "medicine_id": med.get("id"),
                "expiry_date": {"$gt": today}
            })
            other_stock = 0
            async for ob in other_batches_cursor:
                other_stock += ob.get("quantity", 0)

            if other_stock < 15 and b.get("quantity", 0) >= 25:
                suggested_transfer = min(b.get("quantity", 0) - 15, 50)
                if suggested_transfer > 0:
                    recommendations.append({
                        "from_pharmacy_id": my_pid,
                        "from_pharmacy_name": ph.get("name"),
                        "to_pharmacy_id": other.get("id"),
                        "to_pharmacy_name": other.get("name"),
                        "batch_id": b.get("id"),
                        "batch_number": b.get("batch_number"),
                        "medicine": {
                            "id": med.get("id"),
                            "name": med.get("name"),
                            "brand": med.get("brand"),
                            "strength": med.get("strength"),
                            "cold_chain": bool(med.get("cold_chain", False))
                        },
                        "surplus_quantity": b.get("quantity"),
                        "recipient_current_stock": other_stock,
                        "recommended_transfer_quantity": suggested_transfer,
                        "distance_km": round(dist, 1),
                        "days_to_expiry": d_rem,
                        "reason": f"Destination pharmacy has only {other_stock} units. You have surplus {b.get('quantity')} units {dist:.1f} km away."
                    })

    return {"recommendations": recommendations}


@router.post("/create-request", status_code=201)
async def create_transfer_request(
    data: ManualTransferCreate,
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy)
):
    my_pid = ph.get("id")
    b = await db["medicine_batches"].find_one({"id": data.batch_id})
    if not b or b.get("pharmacy_id") != my_pid:
        raise HTTPException(404, "Batch not found in your inventory")

    exp_d = _parse_date(b.get("expiry_date"))
    if days_remaining(exp_d) < 30:
        raise HTTPException(422, "Cannot transfer batch expiring in less than 30 days")

    if data.quantity > b.get("quantity", 0):
        raise HTTPException(422, f"Transfer quantity exceeds available stock ({b.get('quantity')})")

    med = await db["medicines"].find_one({"id": b.get("medicine_id")})
    if not med or not med.get("transferable", 1):
        raise HTTPException(422, "This medicine category is restricted and cannot be transferred")

    to_ph = await db["pharmacies"].find_one({"id": data.to_pharmacy_id})
    if not to_ph or to_ph.get("status") not in ("approved", "verified"):
        raise HTTPException(404, "Destination pharmacy not found or not verified")

    dist = haversine_km(ph.get("latitude"), ph.get("longitude"), to_ph.get("latitude"), to_ph.get("longitude"))

    next_id = await MongoDBManager.get_next_id("stock_transfer_requests")
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    transfer = {
        "id": next_id,
        "from_pharmacy_id": my_pid,
        "to_pharmacy_id": to_ph.get("id"),
        "batch_id": b.get("id"),
        "quantity": data.quantity,
        "distance_km": round(dist, 1) if dist is not None else None,
        "status": "recommended",
        "compliance_confirmed": False,
        "history": [{
            "status": "recommended",
            "actor_id": ph.get("owner_id"),
            "actor_role": "pharmacy_owner",
            "note": "Transfer request created",
            "timestamp": now_str
        }],
        "created_at": now_str
    }
    await db["stock_transfer_requests"].insert_one(transfer)

    # Notify destination pharmacy
    if to_ph.get("owner_id"):
        await create_notification(
            db,
            user_id=to_ph.get("owner_id"),
            category="transfer",
            title="New Stock Coordination Offer",
            message=f"{ph.get('name')} has offered {data.quantity} units of {med.get('name')} ({b.get('batch_number')}).",
            panel="pharmacy",
            link_url="/pharmacy/coordination",
        )

    await log_action(db, ph.get("owner_id"), "create_transfer_request", "stock_transfer", next_id)
    return await _format_transfer(transfer, db)


@router.get("/mine")
async def list_my_transfers(
    role: str = Query("all", pattern="^(all|outgoing|incoming)$"),
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy)
):
    my_pid = ph.get("id")
    if role == "outgoing":
        q = {"from_pharmacy_id": my_pid}
    elif role == "incoming":
        q = {"to_pharmacy_id": my_pid}
    else:
        q = {"$or": [{"from_pharmacy_id": my_pid}, {"to_pharmacy_id": my_pid}]}

    cursor = db["stock_transfer_requests"].find(q).sort("id", -1)
    results = []
    async for r in cursor:
        results.append(await _format_transfer(r, db))
    return results


@router.patch("/{transfer_id}/action")
async def update_transfer_status(
    transfer_id: int,
    data: TransferActionIn,
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy)
):
    tr = await db["stock_transfer_requests"].find_one({"id": transfer_id})
    if not tr:
        raise HTTPException(404, "Transfer request not found")

    my_pid = ph.get("id")
    is_sender = (tr.get("from_pharmacy_id") == my_pid)
    is_receiver = (tr.get("to_pharmacy_id") == my_pid)

    if not is_sender and not is_receiver:
        raise HTTPException(403, "Not authorized to modify this transfer")

    history = list(tr.get("history") or [])
    new_status = tr.get("status")
    compliance_confirmed = tr.get("compliance_confirmed", False)

    if data.action == "sender_approve":
        if not is_sender:
            raise HTTPException(403, "Only sending pharmacy can approve as sender")
        new_status = "sender_approved"
    elif data.action == "sender_reject":
        if not is_sender:
            raise HTTPException(403, "Only sending pharmacy can reject")
        new_status = "sender_rejected"
    elif data.action == "receiver_approve":
        if not is_receiver:
            raise HTTPException(403, "Only receiving pharmacy can approve as receiver")
        new_status = "receiver_approved"
    elif data.action == "receiver_reject":
        if not is_receiver:
            raise HTTPException(403, "Only receiving pharmacy can reject")
        new_status = "receiver_rejected"
    elif data.action == "compliance_confirm":
        compliance_confirmed = True
        new_status = "compliance_checked"

    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    history.append({
        "status": new_status,
        "actor_id": ph.get("owner_id"),
        "pharmacy_id": my_pid,
        "action": data.action,
        "note": data.note,
        "timestamp": now_str
    })

    await db["stock_transfer_requests"].update_one(
        {"id": transfer_id},
        {"$set": {
            "status": new_status,
            "compliance_confirmed": compliance_confirmed,
            "history": history
        }}
    )

    await log_action(db, ph.get("owner_id"), f"transfer_{data.action}", "stock_transfer", transfer_id)
    updated = await db["stock_transfer_requests"].find_one({"id": transfer_id})
    return await _format_transfer(updated, db)


@router.post("/{transfer_id}/execute")
async def execute_completed_transfer(
    transfer_id: int,
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy)
):
    tr = await db["stock_transfer_requests"].find_one({"id": transfer_id})
    if not tr:
        raise HTTPException(404, "Transfer request not found")

    if tr.get("status") == "completed":
        raise HTTPException(400, "Transfer already completed")

    if not tr.get("compliance_confirmed"):
        raise HTTPException(400, "Transfer requires drug regulatory compliance check before execution")

    sender_batch = await db["medicine_batches"].find_one({"id": tr.get("batch_id")})
    if not sender_batch or sender_batch.get("quantity", 0) < tr.get("quantity", 0):
        raise HTTPException(400, "Sender does not have sufficient stock to execute transfer")

    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    qty = tr.get("quantity", 0)

    # Deduct from sender
    await db["medicine_batches"].update_one(
        {"id": sender_batch["id"]},
        {"$inc": {"quantity": -qty}, "$set": {"updated_at": now_str}}
    )
    sender_txn_id = await MongoDBManager.get_next_id("inventory_transactions")
    await db["inventory_transactions"].insert_one({
        "id": sender_txn_id,
        "batch_id": sender_batch["id"],
        "pharmacy_id": tr.get("from_pharmacy_id"),
        "txn_type": "transfer",
        "quantity_change": -qty,
        "note": f"Transferred to Pharmacy #{tr.get('to_pharmacy_id')} (Transfer #{tr.get('id')})",
        "created_by": ph.get("owner_id"),
        "created_at": now_str
    })

    # Add or update batch at receiver pharmacy
    receiver_batch = await db["medicine_batches"].find_one({
        "pharmacy_id": tr.get("to_pharmacy_id"),
        "medicine_id": sender_batch.get("medicine_id"),
        "batch_number": sender_batch.get("batch_number")
    })

    if receiver_batch:
        await db["medicine_batches"].update_one(
            {"id": receiver_batch["id"]},
            {"$inc": {"quantity": qty}, "$set": {"updated_at": now_str}}
        )
        rec_batch_id = receiver_batch["id"]
    else:
        rec_batch_id = await MongoDBManager.get_next_id("medicine_batches")
        await db["medicine_batches"].insert_one({
            "id": rec_batch_id,
            "pharmacy_id": tr.get("to_pharmacy_id"),
            "medicine_id": sender_batch.get("medicine_id"),
            "batch_number": sender_batch.get("batch_number"),
            "manufacturer": sender_batch.get("manufacturer"),
            "quantity": qty,
            "expiry_date": sender_batch.get("expiry_date"),
            "purchase_price": sender_batch.get("purchase_price"),
            "selling_price": sender_batch.get("selling_price"),
            "created_at": now_str,
            "updated_at": now_str
        })

    receiver_txn_id = await MongoDBManager.get_next_id("inventory_transactions")
    await db["inventory_transactions"].insert_one({
        "id": receiver_txn_id,
        "batch_id": rec_batch_id,
        "pharmacy_id": tr.get("to_pharmacy_id"),
        "txn_type": "transfer",
        "quantity_change": qty,
        "note": f"Received from Pharmacy #{tr.get('from_pharmacy_id')} (Transfer #{tr.get('id')})",
        "created_by": ph.get("owner_id"),
        "created_at": now_str
    })

    history = list(tr.get("history") or [])
    history.append({
        "status": "completed",
        "actor_id": ph.get("owner_id"),
        "note": "Stock physically transferred and balanced in inventory",
        "timestamp": now_str
    })

    await db["stock_transfer_requests"].update_one(
        {"id": transfer_id},
        {"$set": {
            "status": "completed",
            "history": history
        }}
    )

    to_ph = await db["pharmacies"].find_one({"id": tr.get("to_pharmacy_id")})
    from_ph = await db["pharmacies"].find_one({"id": tr.get("from_pharmacy_id")})
    if to_ph and to_ph.get("owner_id"):
        await create_notification(
            db, to_ph.get("owner_id"), "transfer", "Transfer Executed",
            f"Successfully received {qty} units from {from_ph.get('name') if from_ph else 'partner pharmacy'}.",
            panel="pharmacy",
            link_url="/pharmacy/coordination",
        )

    await log_action(db, ph.get("owner_id"), "execute_transfer", "stock_transfer", transfer_id)
    updated = await db["stock_transfer_requests"].find_one({"id": transfer_id})
    return await _format_transfer(updated, db)


@router.get("/admin/all")
async def admin_list_all_transfers(
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("admin"))
):
    cursor = db["stock_transfer_requests"].find({}).sort("id", -1)
    results = []
    async for r in cursor:
        results.append(await _format_transfer(r, db))
    return results
