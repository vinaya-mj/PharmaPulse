import re
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.deps import get_my_pharmacy
from app.db.mongodb import get_mongo_db, MongoDBManager
from app.schemas.inventory import BatchCreate, BatchUpdate, SaleIn
from app.services.audit_service import log_action
from app.services.expiry_service import days_remaining, expiry_status

router = APIRouter(prefix="/api/inventory", tags=["inventory"])


def _parse_date(d) -> date:
    if isinstance(d, date):
        return d
    if isinstance(d, datetime):
        return d.date()
    if isinstance(d, str):
        return date.fromisoformat(d.split("T")[0])
    return date.today()


def _batch_out(b: dict, m: dict, warning_days: int = 30) -> dict:
    exp_date = _parse_date(b.get("expiry_date"))
    return {
        "id": b.get("id"),
        "medicine": {
            "id": m.get("id"),
            "name": m.get("name"),
            "brand": m.get("brand"),
            "generic_name": m.get("generic_name") or m.get("name"),
            "strength": m.get("strength"),
            "category": m.get("category"),
            "dosage_form": m.get("dosage_form"),
        },
        "batch_number": b.get("batch_number"),
        "manufacturer": b.get("manufacturer"),
        "quantity": b.get("quantity", 0),
        "manufacturing_date": b.get("manufacturing_date"),
        "expiry_date": exp_date.isoformat(),
        "purchase_price": b.get("purchase_price", 0.0),
        "selling_price": b.get("selling_price", 0.0),
        "is_recalled": b.get("is_recalled") in (True, 1),
        "recall_reason": b.get("recall_reason"),
        "updated_at": b.get("updated_at"),
        "days_remaining": days_remaining(exp_date),
        "expiry_status": expiry_status(exp_date, warning_days),
    }


async def _own_batch(db, ph: dict, batch_id: int) -> tuple[dict, dict]:
    b = await db["medicine_batches"].find_one({"id": batch_id})
    if not b or b.get("pharmacy_id") != ph.get("id"):
        raise HTTPException(404, "Batch not found")
    med = await db["medicines"].find_one({"id": b.get("medicine_id")})
    if not med:
        med = {"id": b.get("medicine_id"), "name": "Unknown", "brand": "Unknown", "strength": ""}
    return b, med


async def _txn(db, b: dict, ph: dict, kind: str, change: int, note: str | None = None):
    next_id = await MongoDBManager.get_next_id("inventory_transactions")
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    await db["inventory_transactions"].insert_one({
        "id": next_id,
        "batch_id": b.get("id"),
        "pharmacy_id": ph.get("id"),
        "txn_type": kind,
        "quantity_change": change,
        "note": note,
        "created_by": ph.get("owner_id"),
        "created_at": now_str,
    })


@router.post("/batches", status_code=201)
async def add_batch(data: BatchCreate, db = Depends(get_mongo_db), ph: dict = Depends(get_my_pharmacy)):
    # 1. Resolve or Create the Medicine record
    med = None
    if data.medicine_id and data.medicine_id > 0:
        med = await db["medicines"].find_one({"id": data.medicine_id})
        if not med:
            raise HTTPException(404, f"Selected catalog medicine with ID {data.medicine_id} not found.")
    else:
        # User is adding an uncatalogued / new custom medicine
        if not data.medicine_name or not data.medicine_name.strip():
            raise HTTPException(422, "Please select an existing medicine or provide a new medicine name.")

        clean_name = data.medicine_name.strip()
        clean_strength = (data.strength or "Standard").strip()
        clean_brand = (data.brand or clean_name).strip()
        clean_generic = (data.generic_name or clean_name).strip()
        clean_composition = (data.composition or f"{clean_name} formulation").strip()
        clean_category = (data.category or "General").strip()
        clean_dosage_form = (data.dosage_form or "Tablet").strip()

        # Check if an existing medicine in the catalog matches intelligently to prevent duplicates
        safe_name = re.escape(clean_name)
        med = await db["medicines"].find_one({
            "name": {"$regex": f"^{safe_name}$", "$options": "i"},
            "strength": {"$regex": f"^{re.escape(clean_strength)}$", "$options": "i"},
        })
        if not med:
            med = await db["medicines"].find_one({
                "name": {"$regex": f"^{safe_name}$", "$options": "i"}
            })

        if not med:
            # Genuinely new medicine: create it in the database catalog
            next_med_id = await MongoDBManager.get_next_id("medicines")
            now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
            med = {
                "id": next_med_id,
                "name": clean_name,
                "brand": clean_brand,
                "generic_name": clean_generic,
                "composition": clean_composition,
                "category": clean_category,
                "dosage_form": clean_dosage_form,
                "strength": clean_strength,
                "requires_prescription": bool(data.requires_prescription),
                "cold_chain": bool(data.cold_chain),
                "transferable": bool(data.transferable),
                "created_at": now_iso,
            }
            await db["medicines"].insert_one(med)
            await log_action(db, ph.get("owner_id"), "create_medicine", "medicine", next_med_id, {
                "name": clean_name,
                "category": clean_category
            })

    # 2. Validate Expiry Date
    if days_remaining(data.expiry_date) < 1:
        raise HTTPException(422, "Cannot add a batch that is already expired.")

    # 3. Check for Duplicate Batch in this Pharmacy
    clean_batch_no = data.batch_number.strip().upper()
    dup = await db["medicine_batches"].find_one({
        "pharmacy_id": ph.get("id"),
        "medicine_id": med.get("id"),
        "batch_number": clean_batch_no,
    })
    if dup:
        raise HTTPException(
            409,
            f"Batch '{clean_batch_no}' already exists for {med.get('name')} in your inventory. "
            "Please update the existing batch quantity from your inventory dashboard."
        )

    # 4. Insert Batch Record into MongoDB Atlas
    next_id = await MongoDBManager.get_next_id("medicine_batches")
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    batch_doc = {
        "id": next_id,
        "pharmacy_id": ph.get("id"),
        "medicine_id": med.get("id"),
        "batch_number": clean_batch_no,
        "manufacturer": (data.manufacturer or "Standard Pharma Labs").strip(),
        "quantity": data.quantity,
        "manufacturing_date": data.manufacturing_date.isoformat() if data.manufacturing_date else None,
        "expiry_date": data.expiry_date.isoformat(),
        "purchase_price": data.purchase_price,
        "selling_price": data.selling_price,
        "is_recalled": False,
        "created_at": now_str,
        "updated_at": now_str,
    }
    await db["medicine_batches"].insert_one(batch_doc)
    await _txn(db, batch_doc, ph, "purchase", data.quantity, f"Initial stock batch entry for {med.get('name')}")

    # 5. Trigger restock notification so Customer Panel search updates immediately
    try:
        from app.routers.customer_features import trigger_restock_notifications
        await trigger_restock_notifications(db, med.get("id"), ph.get("id"))
    except Exception as notif_err:
        logger.warning(f"Note: Restock notification: {notif_err}")

    await log_action(db, ph.get("owner_id"), "add_batch", "batch", next_id, {
        "medicine_name": med.get("name"),
        "batch_number": clean_batch_no,
        "quantity": data.quantity
    })

    return _batch_out(batch_doc, med)


@router.get("/batches")
async def list_batches(
    q: str | None = Query(default=None, max_length=100),
    status: str | None = Query(default=None, pattern="^(ok|expiring_soon|expired)$"),
    warning_days: int = Query(30, ge=1, le=365),
    sort: str = Query("expiry_date", pattern="^(expiry_date|quantity|name)$"),
    order: str = Query("asc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    def _val(x, default=None):
        if hasattr(x, "default"):
            return x.default
        return x if x is not None else default

    clean_q = str(_val(q, "") or "").strip()
    clean_status = _val(status, None)
    val_warning_days = int(_val(warning_days, 30) or 30)
    clean_sort = str(_val(sort, "expiry_date") or "expiry_date")
    clean_order = str(_val(order, "asc") or "asc")
    val_page = int(_val(page, 1) or 1)
    val_page_size = int(_val(page_size, 20) or 20)

    today = date.today()
    batch_filter = {"pharmacy_id": ph.get("id")}

    batches_cursor = db["medicine_batches"].find(batch_filter)
    all_batches = []
    med_ids = set()
    async for b in batches_cursor:
        all_batches.append(b)
        med_ids.add(b.get("medicine_id"))

    # Fetch medicines map
    meds_cursor = db["medicines"].find({"id": {"$in": list(med_ids)}})
    med_map = {}
    async for m in meds_cursor:
        med_map[m["id"]] = m

    filtered = []
    for b in all_batches:
        m = med_map.get(b.get("medicine_id"), {"id": b.get("medicine_id"), "name": "Unknown", "brand": "", "strength": ""})
        # search filter
        if clean_q:
            sq = clean_q.lower()
            if (sq not in m.get("name", "").lower() and
                sq not in m.get("brand", "").lower() and
                sq not in m.get("composition", "").lower() and
                sq not in b.get("batch_number", "").lower()):
                continue

        exp_d = _parse_date(b.get("expiry_date"))
        st = expiry_status(exp_d, val_warning_days, today)
        if clean_status and st != clean_status:
            continue

        item = _batch_out(b, m, val_warning_days)
        item["_sort_name"] = m.get("name", "").lower()
        filtered.append(item)

    # Sort
    reverse = (clean_order == "desc")
    if clean_sort == "quantity":
        filtered.sort(key=lambda x: x["quantity"], reverse=reverse)
    elif clean_sort == "name":
        filtered.sort(key=lambda x: x["_sort_name"], reverse=reverse)
    else:
        filtered.sort(key=lambda x: x["expiry_date"], reverse=reverse)

    total = len(filtered)
    start = (val_page - 1) * val_page_size
    paged_items = filtered[start:start + val_page_size]
    for it in paged_items:
        it.pop("_sort_name", None)

    return {"items": paged_items, "total": total, "page": val_page, "page_size": val_page_size}


@router.patch("/batches/{batch_id}")
async def update_batch(
    batch_id: int,
    data: BatchUpdate,
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    b, med = await _own_batch(db, ph, batch_id)
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    updates = {"updated_at": now_str}

    if data.quantity is not None and data.quantity != b.get("quantity"):
        exp_d = _parse_date(b.get("expiry_date"))
        if days_remaining(exp_d) < 1 and data.quantity > b.get("quantity", 0):
            raise HTTPException(409, "Cannot increase stock of an expired batch")
        await _txn(db, b, ph, "adjustment", data.quantity - b.get("quantity", 0), data.note or "Manual stock update")
        updates["quantity"] = data.quantity

    if data.purchase_price is not None:
        updates["purchase_price"] = data.purchase_price
    if data.selling_price is not None:
        updates["selling_price"] = data.selling_price

    await db["medicine_batches"].update_one({"id": batch_id}, {"$set": updates})
    updated_b = await db["medicine_batches"].find_one({"id": batch_id})
    await log_action(db, ph.get("owner_id"), "update_batch", "batch", batch_id)
    return _batch_out(updated_b, med)


@router.post("/batches/{batch_id}/sale")
async def record_sale(
    batch_id: int,
    data: SaleIn,
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    b, med = await _own_batch(db, ph, batch_id)
    if b.get("is_recalled") in (True, 1):
        raise HTTPException(409, "This batch has been recalled by regulatory authorities and is blocked from dispensing.")
    exp_d = _parse_date(b.get("expiry_date"))
    if days_remaining(exp_d) < 1:
        raise HTTPException(409, "Expired medicine cannot be sold")
    if data.quantity > b.get("quantity", 0):
        raise HTTPException(409, f"Only {b.get('quantity', 0)} units in stock")

    new_qty = b.get("quantity", 0) - data.quantity
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    await db["medicine_batches"].update_one(
        {"id": batch_id},
        {"$set": {"quantity": new_qty, "updated_at": now_str}}
    )
    await _txn(db, b, ph, "sale", -data.quantity)

    # Insert into sales history
    next_sale_id = await MongoDBManager.get_next_id("sales_history")
    await db["sales_history"].insert_one({
        "id": next_sale_id,
        "pharmacy_id": ph.get("id"),
        "medicine_id": med.get("id"),
        "sale_date": date.today().isoformat(),
        "quantity_sold": data.quantity,
        "is_synthetic": 0,
    })

    await log_action(db, ph.get("owner_id"), "record_sale", "batch", batch_id, {"quantity": data.quantity})
    updated_b = await db["medicine_batches"].find_one({"id": batch_id})
    return _batch_out(updated_b, med)


@router.post("/batches/{batch_id}/write-off")
async def write_off_expired(
    batch_id: int,
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    b, med = await _own_batch(db, ph, batch_id)
    exp_d = _parse_date(b.get("expiry_date"))
    if days_remaining(exp_d) >= 1:
        raise HTTPException(409, "Only expired batches can be written off")

    if b.get("quantity", 0) > 0:
        await _txn(db, b, ph, "expired_writeoff", -b.get("quantity", 0), "Expired stock removed for disposal")
        now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
        await db["medicine_batches"].update_one(
            {"id": batch_id},
            {"$set": {"quantity": 0, "updated_at": now_str}}
        )

    await log_action(db, ph.get("owner_id"), "write_off_expired", "batch", batch_id)
    updated_b = await db["medicine_batches"].find_one({"id": batch_id})
    return _batch_out(updated_b, med)


@router.get("/batches/{batch_id}/history")
async def batch_history(
    batch_id: int,
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    await _own_batch(db, ph, batch_id)
    cursor = db["inventory_transactions"].find({"batch_id": batch_id}).sort("id", -1)
    rows = []
    async for r in cursor:
        rows.append({
            "id": r.get("id"),
            "type": r.get("txn_type"),
            "quantity_change": r.get("quantity_change"),
            "note": r.get("note"),
            "created_at": r.get("created_at"),
        })
    return rows


@router.get("/alerts")
async def alerts(
    warning_days: int = Query(30, ge=1, le=365),
    low_stock_threshold: int = Query(20, ge=1, le=100000),
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    batches_cursor = db["medicine_batches"].find({"pharmacy_id": ph.get("id")})
    batches = []
    med_ids = set()
    async for b in batches_cursor:
        batches.append(b)
        med_ids.add(b.get("medicine_id"))

    meds_cursor = db["medicines"].find({"id": {"$in": list(med_ids)}})
    med_map = {}
    async for m in meds_cursor:
        med_map[m["id"]] = m

    expired, expiring, usable = [], [], {}
    for b in batches:
        m = med_map.get(b.get("medicine_id"), {"id": b.get("medicine_id"), "name": "Unknown", "brand": "", "strength": ""})
        exp_d = _parse_date(b.get("expiry_date"))
        st = expiry_status(exp_d, warning_days)
        qty = b.get("quantity", 0)

        if st == "expired":
            if qty > 0:
                expired.append(_batch_out(b, m, warning_days))
            continue
        if st == "expiring_soon" and qty > 0:
            expiring.append(_batch_out(b, m, warning_days))

        mid = m["id"]
        usable.setdefault(mid, [m.get("name", ""), 0])[1] += qty

    low = [
        {"medicine_id": mid, "name": v[0], "usable_quantity": v[1]}
        for mid, v in usable.items() if v[1] < low_stock_threshold
    ]
    expiring.sort(key=lambda x: x["days_remaining"])
    return {
        "expired": expired,
        "expiring_soon": expiring,
        "low_stock": low,
        "warning_days": warning_days,
        "low_stock_threshold": low_stock_threshold,
    }


@router.get("/expired")
async def expired_stock(db = Depends(get_mongo_db), ph: dict = Depends(get_my_pharmacy)):
    batches_cursor = db["medicine_batches"].find({"pharmacy_id": ph.get("id")})
    batches = []
    med_ids = set()
    async for b in batches_cursor:
        batches.append(b)
        med_ids.add(b.get("medicine_id"))

    meds_cursor = db["medicines"].find({"id": {"$in": list(med_ids)}})
    med_map = {}
    async for m in meds_cursor:
        med_map[m["id"]] = m

    items = []
    loss = 0.0
    for b in batches:
        m = med_map.get(b.get("medicine_id"), {"id": b.get("medicine_id"), "name": "Unknown", "brand": "", "strength": ""})
        exp_d = _parse_date(b.get("expiry_date"))
        if expiry_status(exp_d) == "expired":
            out = _batch_out(b, m)
            items.append(out)
            loss += out["quantity"] * out["purchase_price"]

    return {"items": items, "estimated_loss_value": round(loss, 2)}


@router.get("/expiry-report")
async def expiry_report(
    warning_days: int = Query(30, ge=1, le=365),
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy),
):
    batches_cursor = db["medicine_batches"].find({"pharmacy_id": ph.get("id")})
    summary = {"ok": 0, "expiring_soon": 0, "expired": 0}
    value_at_risk = 0.0
    count = 0

    async for b in batches_cursor:
        count += 1
        exp_d = _parse_date(b.get("expiry_date"))
        st = expiry_status(exp_d, warning_days)
        summary[st] += 1
        if st != "ok":
            value_at_risk += b.get("quantity", 0) * b.get("purchase_price", 0.0)

    return {
        "generated_on": date.today().isoformat(),
        "total_batches": count,
        "batches_by_status": summary,
        "purchase_value_at_risk": round(value_at_risk, 2),
        "warning_days": warning_days,
    }
