from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException

from app.core.deps import get_my_pharmacy, require_roles, UserProxy
from app.db.mongodb import get_mongo_db, MongoDBManager
from app.schemas.inventory import RequestCreate, RequestUpdate
from app.services.audit_service import log_action

router = APIRouter(prefix="/api/requests", tags=["customer-requests"])


def _out(r: dict, med: dict, ph: dict) -> dict:
    return {
        "id": r.get("id"),
        "medicine": {
            "id": med.get("id"),
            "name": med.get("name"),
            "strength": med.get("strength"),
        },
        "pharmacy": {
            "id": ph.get("id"),
            "name": ph.get("name"),
            "contact_phone": ph.get("contact_phone"),
        },
        "quantity": r.get("quantity"),
        "status": r.get("status"),
        "pharmacy_note": r.get("pharmacy_note"),
        "created_at": r.get("created_at"),
    }


@router.post("", status_code=201)
async def create_request(
    data: RequestCreate,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    ph = await db["pharmacies"].find_one({"id": data.pharmacy_id})
    med = await db["medicines"].find_one({"id": data.medicine_id})
    if not ph or ph.get("status") not in ("verified", "approved") or not med:
        raise HTTPException(404, "Pharmacy or medicine not found")

    next_id = await MongoDBManager.get_next_id("customer_requests")
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    req_doc = {
        "id": next_id,
        "customer_id": user.id,
        "pharmacy_id": ph["id"],
        "medicine_id": med["id"],
        "quantity": data.quantity,
        "status": "pending",
        "pharmacy_note": None,
        "created_at": now_str,
    }
    await db["customer_requests"].insert_one(req_doc)
    await log_action(db, user.id, "create_request", "customer_request", next_id)

    return _out(req_doc, med, ph)


@router.get("/mine")
async def my_requests(
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    cursor = db["customer_requests"].find({"customer_id": user.id}).sort("id", -1)
    results = []
    async for r in cursor:
        med = await db["medicines"].find_one({"id": r.get("medicine_id")}) or {"id": r.get("medicine_id"), "name": "Unknown", "strength": ""}
        ph = await db["pharmacies"].find_one({"id": r.get("pharmacy_id")}) or {"id": r.get("pharmacy_id"), "name": "Unknown", "contact_phone": ""}
        results.append(_out(r, med, ph))
    return results


@router.post("/{request_id}/cancel")
async def cancel_request(
    request_id: int,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("customer")),
):
    r = await db["customer_requests"].find_one({"id": request_id})
    if not r or r.get("customer_id") != user.id:
        raise HTTPException(404, "Request not found")
    if r.get("status") != "pending":
        raise HTTPException(409, "Only pending requests can be cancelled")

    await db["customer_requests"].update_one(
        {"id": request_id},
        {"$set": {"status": "cancelled"}}
    )
    await log_action(db, user.id, "cancel_request", "customer_request", request_id)
    return {"id": request_id, "status": "cancelled"}


@router.get("/incoming")
async def incoming(
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    cursor = db["customer_requests"].find({"pharmacy_id": ph.get("id")}).sort("id", -1)
    results = []
    async for r in cursor:
        med = await db["medicines"].find_one({"id": r.get("medicine_id")}) or {"id": r.get("medicine_id"), "name": "Unknown", "strength": ""}
        results.append(_out(r, med, ph))
    return results


@router.patch("/{request_id}")
async def respond(
    request_id: int,
    data: RequestUpdate,
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    r = await db["customer_requests"].find_one({"id": request_id})
    if not r or r.get("pharmacy_id") != ph.get("id"):
        raise HTTPException(404, "Request not found")
    if r.get("status") != "pending":
        raise HTTPException(409, "This request was already handled")

    await db["customer_requests"].update_one(
        {"id": request_id},
        {"$set": {"status": data.status, "pharmacy_note": data.pharmacy_note}}
    )
    await log_action(db, ph.get("owner_id"), "respond_request", "customer_request", request_id, {"status": data.status})
    return {"id": request_id, "status": data.status}
