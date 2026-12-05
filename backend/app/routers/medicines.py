import re
from fastapi import APIRouter, Depends, HTTPException, Query
from app.core.deps import require_roles, UserProxy
from app.db.mongodb import get_mongo_db, MongoDBManager
from app.schemas.inventory import MedicineCreate
from app.services.audit_service import log_action

router = APIRouter(prefix="/api/medicines", tags=["medicines"])


def _out(m: dict) -> dict:
    return {
        "id": m.get("id"),
        "name": m.get("name"),
        "brand": m.get("brand"),
        "generic_name": m.get("generic_name") or m.get("name"),
        "composition": m.get("composition"),
        "category": m.get("category"),
        "dosage_form": m.get("dosage_form") or "Tablet",
        "strength": m.get("strength"),
        "requires_prescription": bool(m.get("requires_prescription", False)),
        "cold_chain": bool(m.get("cold_chain", False)),
        "transferable": bool(m.get("transferable", True)),
    }


@router.get("")
async def list_medicines(
    q: str | None = Query(default=None, max_length=100),
    skip: int = Query(0, ge=0),
    limit: int = Query(0, ge=0),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("pharmacy_owner", "admin")),
):
    query_filter = {}
    if q and q.strip():
        safe_q = re.escape(q.strip())
        query_filter["$or"] = [
            {"name": {"$regex": safe_q, "$options": "i"}},
            {"brand": {"$regex": safe_q, "$options": "i"}},
            {"generic_name": {"$regex": safe_q, "$options": "i"}},
            {"composition": {"$regex": safe_q, "$options": "i"}},
            {"category": {"$regex": safe_q, "$options": "i"}},
            {"strength": {"$regex": safe_q, "$options": "i"}},
        ]

    cursor = db["medicines"].find(query_filter).sort("name", 1).skip(skip)
    if limit and limit > 0:
        cursor = cursor.limit(limit)
    medicines = []
    async for m in cursor:
        medicines.append(_out(m))
    return medicines


@router.post("", status_code=201)
async def create_medicine(
    data: MedicineCreate,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("pharmacy_owner", "admin")),
):
    if user.role == "pharmacy_owner":
        ph = await db["pharmacies"].find_one({"owner_id": user.id})
        if not ph or ph.get("status") not in ("verified", "approved"):
            raise HTTPException(403, "Your pharmacy is not verified by the admin yet")

    clean_name = data.name.strip()
    clean_brand = (data.brand or clean_name).strip()
    clean_strength = (data.strength or "Standard").strip()

    exists = await db["medicines"].find_one({
        "name": {"$regex": f"^{re.escape(clean_name)}$", "$options": "i"},
        "strength": {"$regex": f"^{re.escape(clean_strength)}$", "$options": "i"},
    })
    if exists:
        if user.role.lower() in ("admin", "state_admin"):
            raise HTTPException(
                409,
                f"A catalog entry for '{clean_name}' ({clean_strength}) already exists.",
            )
        return _out(exists)

    next_id = await MongoDBManager.get_next_id("medicines")
    med_doc = {
        "id": next_id,
        "name": clean_name,
        "brand": clean_brand,
        "generic_name": (data.generic_name or clean_name).strip(),
        "composition": (data.composition or f"{clean_name} formulation").strip(),
        "category": (data.category or "General").strip(),
        "dosage_form": (data.dosage_form or "Tablet").strip(),
        "strength": clean_strength,
        "requires_prescription": 1 if data.requires_prescription else 0,
        "cold_chain": 1 if data.cold_chain else 0,
        "transferable": 1 if data.transferable else 0,
    }
    await db["medicines"].insert_one(med_doc)
    await log_action(db, user.id, "create_medicine", "medicine", next_id)

    return _out(med_doc)


@router.put("/{medicine_id}")
async def update_medicine(
    medicine_id: int,
    data: MedicineCreate,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(require_roles("admin")),
):
    existing = await db["medicines"].find_one({"id": medicine_id})
    if not existing:
        raise HTTPException(404, "Medicine not found")

    clean_name = data.name.strip()
    clean_brand = (data.brand or clean_name).strip()
    clean_strength = (data.strength or "Standard").strip()

    dup = await db["medicines"].find_one({
        "id": {"$ne": medicine_id},
        "name": {"$regex": f"^{re.escape(clean_name)}$", "$options": "i"},
        "strength": {"$regex": f"^{re.escape(clean_strength)}$", "$options": "i"},
    })
    if dup:
        raise HTTPException(
            409,
            f"Another catalog entry already exists for '{clean_name}' ({clean_strength}).",
        )

    updates = {
        "name": clean_name,
        "brand": clean_brand,
        "generic_name": (data.generic_name or clean_name).strip(),
        "composition": (data.composition or f"{clean_name} formulation").strip(),
        "category": (data.category or "General").strip(),
        "dosage_form": (data.dosage_form or "Tablet").strip(),
        "strength": clean_strength,
        "requires_prescription": 1 if data.requires_prescription else 0,
        "cold_chain": 1 if data.cold_chain else 0,
        "transferable": 1 if data.transferable else 0,
    }
    await db["medicines"].update_one({"id": medicine_id}, {"$set": updates})
    await log_action(db, user.id, "update_medicine", "medicine", medicine_id, {"name": clean_name})

    updated = await db["medicines"].find_one({"id": medicine_id})
    return _out(updated)
