import uuid
from datetime import date, datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.db.mongodb import get_mongo_db, MongoDBManager
from app.core.deps import get_my_pharmacy
from app.services.audit_service import log_action

router = APIRouter(prefix="/api/pharmacy", tags=["pharmacy-features"])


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


# Schemas
class PurchaseOrderItemCreate(BaseModel):
    medicine_id: int
    quantity: int = Field(gt=0)
    unit_price: float = Field(gt=0)
    batch_number: str | None = None
    expiry_date: date | None = None


class PurchaseOrderCreate(BaseModel):
    supplier_name: str = Field(min_length=2, max_length=150)
    notes: str | None = None
    items: list[PurchaseOrderItemCreate] = Field(min_length=1)


class POStatusUpdate(BaseModel):
    status: str = Field(pattern="^(ordered|received|cancelled)$")


class ReconciliationCountItem(BaseModel):
    batch_id: int
    physical_quantity: int = Field(ge=0)
    reason: str | None = None


class ReconciliationSubmitPayload(BaseModel):
    items: list[ReconciliationCountItem] = Field(min_length=1)


# =====================================================================
# 1. DEAD STOCK DETECTION (MongoDB Atlas)
# =====================================================================

@router.get("/dead-stock")
async def get_dead_stock(
    threshold_days: int = Query(default=60, ge=15, le=365),
    stagnant_days_threshold: int | None = Query(default=None),
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    """
    Identifies non-moving and slow-moving stock across the pharmacy.
    Calculates tied-up capital value, days since last sale, and recommended action.
    """
    raw_thresh = stagnant_days_threshold if stagnant_days_threshold is not None else threshold_days
    val_days = int(_val(raw_thresh, 60))
    today = date.today()

    cursor = db["medicine_batches"].find({
        "pharmacy_id": ph.id,
        "quantity": {"$gt": 0},
    }).sort("expiry_date", 1)
    batches = await cursor.to_list(length=2000)

    # Pre-fetch medicines map
    med_ids = list({b.get("medicine_id") for b in batches if b.get("medicine_id")})
    meds_cursor = db["medicines"].find({"id": {"$in": med_ids}})
    meds_list = await meds_cursor.to_list(length=len(med_ids) + 10)
    med_map = {m["id"]: m for m in meds_list}

    dead_items = []
    total_locked_capital = 0.0
    total_stagnant_units = 0

    past_30d_str = (today - timedelta(days=30)).isoformat()

    # Pre-fetch past 30 days sales for all medicines in 1 aggregation
    sales_pipeline = [
        {
            "$match": {
                "pharmacy_id": ph.id,
                "sale_date": {"$gte": past_30d_str},
            }
        },
        {
            "$group": {
                "_id": "$medicine_id",
                "total_qty": {"$sum": "$quantity_sold"}
            }
        }
    ]
    agg_cur = await db["sales_history"].aggregate(sales_pipeline)
    agg_res = await agg_cur.to_list(length=5000)
    recent_sales_map = {item["_id"]: item["total_qty"] for item in agg_res if item.get("_id")}

    for b in batches:
        m = med_map.get(b.get("medicine_id"))
        if not m:
            continue

        # Find last sale date from sales_history or inventory_transactions
        last_sale_doc = await db["sales_history"].find_one(
            {"pharmacy_id": ph.id, "medicine_id": m["id"]},
            sort=[("sale_date", -1)]
        )
        last_sale = None
        if last_sale_doc and last_sale_doc.get("sale_date"):
            last_sale = _parse_date(last_sale_doc["sale_date"])

        if not last_sale:
            last_txn = await db["inventory_transactions"].find_one(
                {"batch_id": b["id"], "txn_type": "sale"},
                sort=[("created_at", -1)]
            )
            if last_txn and last_txn.get("created_at"):
                last_sale = _parse_date(last_txn["created_at"])

        b_updated = _parse_date(b.get("updated_at")) or _parse_date(b.get("created_at")) or today
        days_stagnant = (today - last_sale).days if last_sale else (today - b_updated).days
        if days_stagnant < 0:
            days_stagnant = 0

        recent_sales_qty = recent_sales_map.get(m["id"], 0)

        # Classification
        is_dead = False
        stock_status = "active"
        if not last_sale or days_stagnant >= val_days:
            is_dead = True
            stock_status = "non_moving"
        elif days_stagnant >= 30 or recent_sales_qty < 5:
            is_dead = True
            stock_status = "slow_moving"

        if is_dead:
            qty = b.get("quantity", 0)
            purchase_price = float(b.get("purchase_price") or 0.0)
            selling_price = float(b.get("selling_price") or 0.0)
            stock_value = round(qty * purchase_price, 2)
            retail_value = round(qty * selling_price, 2)
            total_locked_capital += stock_value
            total_stagnant_units += qty

            exp_date = _parse_date(b.get("expiry_date")) or (today + timedelta(days=180))
            days_to_exp = (exp_date - today).days
            discount_pct = 15
            if days_to_exp < 60:
                rec_action = "CRITICAL: Near expiry. Apply immediate 20-30% FEFO discount or coordinate peer transfer."
                urgency = "high"
                discount_pct = 30
            elif stock_status == "non_moving":
                rec_action = "Non-moving stock: Freeze new orders for this molecule. Propose return to distributor or inter-store transfer."
                urgency = "medium"
                discount_pct = 20
            else:
                rec_action = "Slow-moving: Bundle with complementary OTC or adjust reorder thresholds."
                urgency = "low"
                discount_pct = 10

            dead_items.append({
                "batch_id": b.get("id"),
                "medicine_id": m.get("id"),
                "medicine_name": m.get("name"),
                "brand": m.get("brand"),
                "composition": m.get("composition"),
                "category": m.get("category"),
                "strength": m.get("strength"),
                "batch_number": b.get("batch_number"),
                "quantity": qty,
                "purchase_price": purchase_price,
                "selling_price": selling_price,
                "stock_value": stock_value,
                "retail_value": retail_value,
                "expiry_date": exp_date.isoformat(),
                "days_to_expiry": days_to_exp,
                "last_sale_date": last_sale.isoformat() if last_sale else None,
                "days_stagnant": days_stagnant,
                "monthly_sales_velocity": recent_sales_qty,
                "classification": stock_status,
                "urgency": urgency,
                "recommended_action": rec_action,
                "recommendation": rec_action,
                "suggested_discount_percent": discount_pct,
            })

    # Sort by highest locked capital first
    dead_items.sort(key=lambda x: -x["stock_value"])

    return {
        "pharmacy_id": ph.id,
        "pharmacy_name": ph.name,
        "dead_stock_count": len(dead_items),
        "total_stagnant_units": total_stagnant_units,
        "total_locked_capital": round(total_locked_capital, 2),
        "threshold_days": val_days,
        "items": dead_items,
    }


# =====================================================================
# 2. SMART PURCHASE ORDERS (MongoDB Atlas)
# =====================================================================

@router.get("/purchase-orders/recommendations")
async def get_po_recommendations(
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    """
    Calculates intelligent purchase order recommendations using current stock levels,
    previous 30-day consumption velocity, and safety lead time.
    """
    today = date.today()
    today_str = today.isoformat()
    past_30d_str = (today - timedelta(days=30)).isoformat()
    lead_time = getattr(ph, "supplier_lead_time_days", None) or 3

    # Fetch medicines
    all_meds = await db["medicines"].find().sort("name", 1).to_list(length=3000)

    # Pre-fetch all active batches for this pharmacy to minimize queries
    batches_cursor = db["medicine_batches"].find({
        "pharmacy_id": ph.id,
        "quantity": {"$gt": 0},
        "is_recalled": {"$ne": True},
    })
    pharmacy_batches = await batches_cursor.to_list(length=5000)

    # Group batches by medicine_id
    batch_map = {}
    for b in pharmacy_batches:
        exp = _parse_date(b.get("expiry_date"))
        if exp and exp <= today:
            continue
        mid = b.get("medicine_id")
        batch_map.setdefault(mid, []).append(b)

    # Pre-fetch 30-day sales volume across all medicines for this pharmacy in 1 single aggregation
    sales_pipeline = [
        {
            "$match": {
                "pharmacy_id": ph.id,
                "sale_date": {"$gte": past_30d_str},
            }
        },
        {
            "$group": {
                "_id": "$medicine_id",
                "total_sales": {"$sum": "$quantity_sold"}
            }
        }
    ]
    sales_cur = await db["sales_history"].aggregate(sales_pipeline)
    sales_agg = await sales_cur.to_list(length=5000)
    sales_map = {item["_id"]: item["total_sales"] for item in sales_agg if item.get("_id")}

    # Pre-fetch pending inbound PO quantities across all medicines for this pharmacy
    pending_po_pipeline = [
        {
            "$lookup": {
                "from": "purchase_orders",
                "localField": "po_id",
                "foreignField": "id",
                "as": "po"
            }
        },
        {"$unwind": "$po"},
        {
            "$match": {
                "po.pharmacy_id": ph.id,
                "po.status": {"$in": ["pending", "ordered"]}
            }
        },
        {
            "$group": {
                "_id": "$medicine_id",
                "pending_qty": {"$sum": "$quantity"}
            }
        }
    ]
    pending_po_cur = await db["purchase_order_items"].aggregate(pending_po_pipeline)
    pending_po_agg = await pending_po_cur.to_list(length=2000)
    pending_po_map = {item["_id"]: item["pending_qty"] for item in pending_po_agg if item.get("_id")}

    recommendations = []
    for m in all_meds:
        mid = m.get("id")
        med_batches = batch_map.get(mid, [])
        current_stock = sum(b.get("quantity", 0) for b in med_batches)

        sales_30d = sales_map.get(mid, 0)
        has_historical_sales = sales_30d > 0
        daily_burn_rate = round(sales_30d / 30.0, 2)
        if daily_burn_rate <= 0 and current_stock <= 10:
            daily_burn_rate = 1.0  # baseline estimate

        # Safety buffer (lead time * 2 days of demand)
        safety_stock = int(daily_burn_rate * lead_time * 2)
        reorder_point = int(daily_burn_rate * lead_time) + safety_stock

        if current_stock <= reorder_point:
            suggested_qty = max(20, int(daily_burn_rate * 30 - current_stock))

            # Latest batch purchase price from pre-fetched batches
            est_unit_price = float(med_batches[-1].get("purchase_price", 25.0)) if med_batches else 25.0

            days_of_supply = round(current_stock / daily_burn_rate, 1) if daily_burn_rate > 0 else 99
            pending_qty = pending_po_map.get(mid, 0)

            # Determine specific reason & risk level
            if current_stock == 0:
                reason = "Stockout! Zero active inventory units available"
                risk_level = "Critical"
            elif days_of_supply <= 3:
                reason = f"Imminent stockout: Only {days_of_supply} days of supply remaining"
                risk_level = "High"
            elif current_stock <= reorder_point:
                reason = f"Below safety reorder point ({reorder_point} units including {lead_time}-day lead time buffer)"
                risk_level = "Medium"
            else:
                reason = "Standard replenishment"
                risk_level = "Low"

            recommendations.append({
                "medicine_id": mid,
                "medicine_name": m.get("name"),
                "brand": m.get("brand") or "Generic",
                "composition": m.get("composition"),
                "category": m.get("category"),
                "strength": m.get("strength"),
                "current_stock": current_stock,
                "monthly_sales": sales_30d,
                "daily_burn_rate": daily_burn_rate,
                "days_of_supply": days_of_supply,
                "suggested_reorder_qty": suggested_qty,
                "estimated_unit_price": est_unit_price,
                "estimated_total_cost": round(suggested_qty * est_unit_price, 2),
                "pending_inbound_qty": pending_qty,
                "has_historical_sales": has_historical_sales,
                "reason": reason,
                "risk_level": risk_level,
                "recommendation_basis": "30-Day Sales Velocity" if has_historical_sales else "Standard Minimum Stock Threshold",
                "urgency": "critical" if current_stock == 0 else ("high" if days_of_supply <= 3 else "medium"),
            })

    recommendations.sort(key=lambda x: (x["current_stock"] > 0, x["days_of_supply"]))

    return {
        "pharmacy_id": ph.id,
        "lead_time_days": lead_time,
        "total_recommendations": len(recommendations),
        "recommendations": recommendations,
    }


@router.get("/purchase-orders")
async def list_purchase_orders(
    status_filter: str | None = Query(default=None),
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    """Lists pharmacy purchase orders with items and status."""
    q = {"pharmacy_id": ph.id}
    clean_filter = _val(status_filter)
    if clean_filter and str(clean_filter).strip():
        q["status"] = str(clean_filter).strip().lower()

    orders = await db["purchase_orders"].find(q).sort("id", -1).to_list(length=500)

    results = []
    for po in orders:
        items = await db["purchase_order_items"].find({"po_id": po["id"]}).to_list(length=100)

        items_out = []
        for itm in items:
            med = await db["medicines"].find_one({"id": itm.get("medicine_id")})
            qty = itm.get("quantity", 0)
            unit_price = float(itm.get("unit_price", 0.0))
            items_out.append({
                "id": itm.get("id"),
                "medicine_id": itm.get("medicine_id"),
                "medicine_name": med.get("name") if med else "Unknown Medicine",
                "brand": med.get("brand") if med else "",
                "quantity": qty,
                "unit_price": unit_price,
                "total_price": round(qty * unit_price, 2),
                "batch_number": itm.get("batch_number"),
                "expiry_date": itm.get("expiry_date"),
            })

        results.append({
            "id": po.get("id"),
            "po_number": po.get("po_number"),
            "supplier_name": po.get("supplier_name"),
            "status": po.get("status"),
            "total_amount": po.get("total_amount"),
            "notes": po.get("notes"),
            "created_at": po.get("created_at"),
            "ordered_at": po.get("ordered_at"),
            "received_at": po.get("received_at"),
            "items_count": len(items_out),
            "items": items_out,
        })

    return results


@router.post("/purchase-orders", status_code=201)
async def create_purchase_order(
    data: PurchaseOrderCreate,
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    """Creates a new purchase order with multiple items."""
    po_num = f"PO-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:4].upper()}"

    total_amt = 0.0
    for item in data.items:
        med = await db["medicines"].find_one({"id": item.medicine_id})
        if not med:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Medicine ID {item.medicine_id} not found.")
        total_amt += round(item.quantity * item.unit_price, 2)

    po_id = await MongoDBManager.get_next_id("purchase_orders")
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    po_doc = {
        "id": po_id,
        "pharmacy_id": ph.id,
        "po_number": po_num,
        "supplier_name": data.supplier_name.strip(),
        "status": "pending",
        "total_amount": round(total_amt, 2),
        "notes": data.notes,
        "created_by_id": ph.owner_id,
        "created_at": now_iso,
        "ordered_at": None,
        "received_at": None,
    }
    await db["purchase_orders"].insert_one(po_doc)

    for item in data.items:
        item_id = await MongoDBManager.get_next_id("purchase_order_items")
        item_doc = {
            "id": item_id,
            "po_id": po_id,
            "medicine_id": item.medicine_id,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "batch_number": item.batch_number,
            "expiry_date": item.expiry_date.isoformat() if item.expiry_date else None,
        }
        await db["purchase_order_items"].insert_one(item_doc)

    await log_action(db, ph.owner_id, "create_purchase_order", "purchase_order", po_id, {"po_number": po_num})

    return {
        "status": "success",
        "message": f"Purchase Order {po_num} created successfully.",
        "po_id": po_id,
        "po_number": po_num,
        "total_amount": round(total_amt, 2),
    }


@router.patch("/purchase-orders/{po_id}/status")
async def update_purchase_order_status(
    po_id: int,
    data: POStatusUpdate,
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    """
    Updates purchase order status. When marked 'received', automatically creates/updates
    batches in pharmacy inventory and writes purchase transaction audit.
    """
    po = await db["purchase_orders"].find_one({"id": po_id, "pharmacy_id": ph.id})
    if not po:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Purchase order not found.")

    target_status = data.status.lower()
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    if target_status == "ordered":
        await db["purchase_orders"].update_one(
            {"id": po_id},
            {"$set": {"status": "ordered", "ordered_at": now_iso}}
        )
    elif target_status == "cancelled":
        if po.get("status") == "received":
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot cancel an already received purchase order.")
        await db["purchase_orders"].update_one(
            {"id": po_id},
            {"$set": {"status": "cancelled"}}
        )
    elif target_status == "received":
        if po.get("status") == "received":
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "This purchase order is already marked received.")

        await db["purchase_orders"].update_one(
            {"id": po_id},
            {"$set": {"status": "received", "received_at": now_iso}}
        )

        # Add received items to pharmacy inventory batches
        items = await db["purchase_order_items"].find({"po_id": po_id}).to_list(length=100)
        for itm in items:
            batch_no = itm.get("batch_number") or f"PO-{po.get('po_number')}-{uuid.uuid4().hex[:4].upper()}"
            exp = itm.get("expiry_date") or (date.today() + timedelta(days=730)).isoformat()
            unit_price = float(itm.get("unit_price", 0.0))
            selling_price = round(unit_price * 1.25, 2)

            batch_id = await MongoDBManager.get_next_id("medicine_batches")
            batch_doc = {
                "id": batch_id,
                "pharmacy_id": ph.id,
                "medicine_id": itm.get("medicine_id"),
                "batch_number": batch_no,
                "manufacturer": po.get("supplier_name", "Supplier"),
                "quantity": itm.get("quantity", 0),
                "expiry_date": exp,
                "purchase_price": unit_price,
                "selling_price": selling_price,
                "is_recalled": False,
                "created_at": now_iso,
                "updated_at": now_iso,
            }
            await db["medicine_batches"].insert_one(batch_doc)

            txn_id = await MongoDBManager.get_next_id("inventory_transactions")
            txn_doc = {
                "id": txn_id,
                "batch_id": batch_id,
                "pharmacy_id": ph.id,
                "txn_type": "purchase",
                "quantity_change": itm.get("quantity", 0),
                "note": f"Received via Purchase Order {po.get('po_number')} from {po.get('supplier_name')}",
                "created_by": ph.owner_id,
                "created_at": now_iso,
            }
            await db["inventory_transactions"].insert_one(txn_doc)

    await log_action(db, ph.owner_id, "update_po_status", "purchase_order", po_id, {"status": target_status})

    return {
        "status": "success",
        "message": f"Purchase order {po.get('po_number')} status updated to '{target_status}'.",
        "po_id": po_id,
        "new_status": target_status,
    }


# =====================================================================
# 3. PHYSICAL STOCK RECONCILIATION (MongoDB Atlas)
# =====================================================================

@router.get("/stock-reconciliation/items")
async def get_reconciliation_inventory(
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    """Lists current system batches for pharmacy physical audit."""
    batches = await db["medicine_batches"].find({"pharmacy_id": ph.id}).sort("expiry_date", 1).to_list(length=3000)

    med_ids = list({b.get("medicine_id") for b in batches if b.get("medicine_id")})
    meds_cursor = db["medicines"].find({"id": {"$in": med_ids}})
    meds_list = await meds_cursor.to_list(length=len(med_ids) + 10)
    med_map = {m["id"]: m for m in meds_list}

    out = []
    for b in batches:
        m = med_map.get(b.get("medicine_id"))
        out.append({
            "batch_id": b.get("id"),
            "medicine_id": b.get("medicine_id"),
            "medicine_name": m.get("name") if m else "Medicine",
            "brand": m.get("brand") if m else "",
            "strength": m.get("strength") if m else "",
            "category": m.get("category") if m else "",
            "batch_number": b.get("batch_number"),
            "system_quantity": b.get("quantity", 0),
            "expiry_date": str(b.get("expiry_date", "")),
            "purchase_price": float(b.get("purchase_price", 0.0)),
            "selling_price": float(b.get("selling_price", 0.0)),
        })

    out.sort(key=lambda x: (x["medicine_name"], x["expiry_date"]))
    return out


@router.post("/stock-reconciliation/submit")
async def submit_stock_reconciliation(
    data: ReconciliationSubmitPayload,
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    """
    Compares physical counts against system stock.
    Calculates variances (missing, excess, matched) and returns reconciliation report.
    """
    report_items = []
    total_missing_units = 0
    total_excess_units = 0
    net_variance_value = 0.0

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    for item in data.items:
        batch = await db["medicine_batches"].find_one({"id": item.batch_id, "pharmacy_id": ph.id})
        if not batch:
            continue

        med = await db["medicines"].find_one({"id": batch.get("medicine_id")})
        sys_qty = batch.get("quantity", 0)
        phys_qty = item.physical_quantity
        variance = phys_qty - sys_qty

        purchase_price = float(batch.get("purchase_price", 0.0))
        variance_val = round(variance * purchase_price, 2)
        net_variance_value += variance_val

        status_type = "matched"
        if variance < 0:
            status_type = "missing"
            total_missing_units += abs(variance)
        elif variance > 0:
            status_type = "excess"
            total_excess_units += variance

        recon_id = await MongoDBManager.get_next_id("stock_reconciliations")
        recon_doc = {
            "id": recon_id,
            "pharmacy_id": ph.id,
            "batch_id": batch["id"],
            "medicine_id": batch.get("medicine_id"),
            "system_quantity": sys_qty,
            "physical_quantity": phys_qty,
            "variance": variance,
            "reason": item.reason,
            "status": "draft",
            "performed_by_id": ph.owner_id,
            "created_at": now_iso,
            "reconciled_at": None,
        }
        await db["stock_reconciliations"].insert_one(recon_doc)

        report_items.append({
            "reconciliation_id": recon_id,
            "batch_id": batch["id"],
            "medicine_name": med.get("name") if med else "Medicine",
            "batch_number": batch.get("batch_number"),
            "system_quantity": sys_qty,
            "physical_quantity": phys_qty,
            "variance": variance,
            "variance_value": variance_val,
            "classification": status_type,
            "reason": item.reason or "Physical stock audit verification",
        })

    return {
        "status": "success",
        "summary": {
            "total_audited_batches": len(report_items),
            "matched_count": sum(1 for i in report_items if i["classification"] == "matched"),
            "missing_count": sum(1 for i in report_items if i["classification"] == "missing"),
            "excess_count": sum(1 for i in report_items if i["classification"] == "excess"),
            "total_missing_units": total_missing_units,
            "total_excess_units": total_excess_units,
            "net_financial_variance": round(net_variance_value, 2),
        },
        "items": report_items,
    }


@router.post("/stock-reconciliation/{reconciliation_id}/confirm")
async def confirm_reconciliation_correction(
    reconciliation_id: int,
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    """
    Authorized pharmacy owner confirms reconciliation correction.
    Updates batch quantity in database and writes audit transaction.
    """
    recon = await db["stock_reconciliations"].find_one({"id": reconciliation_id, "pharmacy_id": ph.id})
    if not recon:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Reconciliation entry not found.")

    if recon.get("status") == "reconciled":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This reconciliation variance has already been adjusted.")

    batch = await db["medicine_batches"].find_one({"id": recon.get("batch_id")})
    if not batch:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Associated medicine batch not found.")

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    variance = recon.get("variance", 0)
    new_qty = recon.get("physical_quantity", 0)

    # Update physical quantity in medicine_batches
    await db["medicine_batches"].update_one(
        {"id": batch["id"]},
        {"$set": {"quantity": new_qty, "updated_at": now_iso}}
    )

    # Record inventory adjustment transaction
    txn_id = await MongoDBManager.get_next_id("inventory_transactions")
    txn_doc = {
        "id": txn_id,
        "batch_id": batch["id"],
        "pharmacy_id": ph.id,
        "txn_type": "adjustment",
        "quantity_change": variance,
        "note": f"Reconciliation audit correction (Sys: {recon.get('system_quantity')} -> Phys: {new_qty}). Reason: {recon.get('reason') or 'Physical count audit'}",
        "created_by": ph.owner_id,
        "created_at": now_iso,
    }
    await db["inventory_transactions"].insert_one(txn_doc)

    # Update reconciliation record status
    await db["stock_reconciliations"].update_one(
        {"id": reconciliation_id},
        {"$set": {"status": "reconciled", "reconciled_at": now_iso}}
    )

    await log_action(
        db,
        ph.owner_id,
        "reconcile_stock",
        "stock_reconciliation",
        recon.get("id"),
        {"variance": variance, "new_quantity": new_qty},
    )

    return {
        "status": "success",
        "message": f"Stock reconciled for batch #{batch.get('batch_number')}. Quantity adjusted to {new_qty}.",
        "new_quantity": new_qty,
        "variance_applied": variance,
    }


# =====================================================================
# 4. PHARMACY OWNER SETTINGS & BUSINESS PREFERENCES (MongoDB Atlas)
# =====================================================================

class PharmacyProfilePrefs(BaseModel):
    contact_phone: str = Field(min_length=7, max_length=20)
    address: str = Field(min_length=5, max_length=300)
    operating_hours: str = Field(default="09:00 AM – 09:30 PM", max_length=120)


class PharmacyNotificationPrefs(BaseModel):
    low_stock_alerts: bool = True
    expiry_alerts: bool = True
    recall_alerts: bool = True
    new_customer_requests: bool = True
    inventory_notifications: bool = True


class PharmacyBusinessPrefs(BaseModel):
    default_inventory_view: str = Field(default="all_batches", pattern="^(all_batches|expiring_soon|low_stock)$")
    low_stock_threshold: int = Field(default=20, ge=1, le=500)
    expiry_warning_days: int = Field(default=30, ge=7, le=180)
    auto_transfer_broadcast: bool = True
    language: str = Field(default="en", max_length=10)
    date_format: str = Field(default="DD/MM/YYYY", pattern="^(DD/MM/YYYY|MM/DD/YYYY|YYYY-MM-DD)$")


class PharmacySecurityPrefs(BaseModel):
    session_timeout_minutes: int = Field(default=60, ge=15, le=480)


class PharmacySettingsPayload(BaseModel):
    profile: PharmacyProfilePrefs | None = None
    notifications: PharmacyNotificationPrefs = PharmacyNotificationPrefs()
    preferences: PharmacyBusinessPrefs = PharmacyBusinessPrefs()
    security: PharmacySecurityPrefs = PharmacySecurityPrefs()


def _default_pharmacy_settings() -> dict:
    return {
        "notifications": PharmacyNotificationPrefs().model_dump(),
        "preferences": PharmacyBusinessPrefs().model_dump(),
        "security": PharmacySecurityPrefs().model_dump(),
    }


@router.get("/settings")
async def get_pharmacy_settings(
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    owner = await db["users"].find_one({"id": ph.owner_id}) or {}
    saved = await db["pharmacy_settings"].find_one({"pharmacy_id": ph.id}) or {}
    defaults = _default_pharmacy_settings()
    return {
        "profile": {
            "pharmacy_name": ph.name,
            "owner_name": owner.get("full_name") or "",
            "email": owner.get("email") or "",
            "contact_phone": ph.contact_phone or "",
            "address": ph.address or "",
            "city": ph.city or "",
            "operating_hours": ph.get("operating_hours") or "09:00 AM – 09:30 PM",
        },
        "licence": {
            "drug_license_no": ph.drug_license_no or "",
            "pharmacy_reg_no": ph.get("pharmacy_reg_no") or "",
            "issuing_authority": ph.get("issuing_authority") or "",
            "license_valid_until": ph.get("license_valid_until"),
            "status": ph.status,
            "license_doc_name": ph.get("license_doc_name"),
            "has_license_doc": bool(ph.get("license_doc_path")),
        },
        "notifications": {**defaults["notifications"], **(saved.get("notifications") or {})},
        "preferences": {**defaults["preferences"], **(saved.get("preferences") or {})},
        "security": {**defaults["security"], **(saved.get("security") or {})},
    }


@router.put("/settings")
async def update_pharmacy_settings(
    data: PharmacySettingsPayload,
    db = Depends(get_mongo_db),
    ph = Depends(get_my_pharmacy),
):
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")

    if data.profile is not None:
        # Only update permitted contact/hours/address fields; never alter verified licence or status fields
        await db["pharmacies"].update_one(
            {"id": ph.id},
            {"$set": {
                "contact_phone": data.profile.contact_phone.strip(),
                "address": data.profile.address.strip(),
                "operating_hours": data.profile.operating_hours.strip(),
            }},
        )

    payload = {
        "pharmacy_id": ph.id,
        "owner_id": ph.owner_id,
        "notifications": data.notifications.model_dump(),
        "preferences": data.preferences.model_dump(),
        "security": data.security.model_dump(),
        "updated_at": now_str,
    }
    await db["pharmacy_settings"].update_one({"pharmacy_id": ph.id}, {"$set": payload}, upsert=True)
    await log_action(db, ph.owner_id, "update_pharmacy_settings", "pharmacy_settings", ph.id)

    updated_ph = await db["pharmacies"].find_one({"id": ph.id}) or {}
    return {
        "profile": {
            "pharmacy_name": updated_ph.get("name"),
            "contact_phone": updated_ph.get("contact_phone"),
            "address": updated_ph.get("address"),
            "operating_hours": updated_ph.get("operating_hours") or "09:00 AM – 09:30 PM",
        },
        "notifications": payload["notifications"],
        "preferences": payload["preferences"],
        "security": payload["security"],
    }
