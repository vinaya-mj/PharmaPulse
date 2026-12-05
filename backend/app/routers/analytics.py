from datetime import date, datetime, timedelta
from fastapi import APIRouter, Depends, Query

from app.core.deps import get_current_user, get_my_pharmacy, require_roles, UserProxy
from app.db.mongodb import get_mongo_db
from app.services.expiry_service import days_remaining, expiry_status

router = APIRouter(prefix="/api/analytics", tags=["analytics-reports"])


def _parse_date(d) -> date:
    if isinstance(d, date):
        return d
    if isinstance(d, datetime):
        return d.date()
    if isinstance(d, str):
        return date.fromisoformat(d.split("T")[0])
    return date.today()


@router.get("/admin/dashboard")
async def get_admin_dashboard_stats(
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("admin"))
):
    """Global system-wide KPI summary for administrator (MongoDB Atlas)."""
    today = date.today().isoformat()

    # Pharmacy statistics
    total_pharmacies = await db["pharmacies"].count_documents({})
    verified_pharmacies = await db["pharmacies"].count_documents({"status": {"$in": ["verified", "approved"]}})
    pending_pharmacies = await db["pharmacies"].count_documents({"status": {"$in": ["pending", "pending_verification"]}})

    # User statistics
    total_users = await db["users"].count_documents({})
    customers = await db["users"].count_documents({"role": "customer"})

    # Medicine and inventory statistics
    total_medicines = await db["medicines"].count_documents({})
    total_batches = await db["medicine_batches"].count_documents({})

    # Active vs Expired batches
    batches_cursor = db["medicine_batches"].find({})
    active_stock_qty = 0
    active_stock_val = 0.0
    expired_count = 0
    expired_val = 0.0
    expiring_soon_count = 0

    async for b in batches_cursor:
        exp_d = _parse_date(b.get("expiry_date"))
        st = expiry_status(exp_d, warning_days=30)
        qty = b.get("quantity", 0)
        price = float(b.get("purchase_price", 0.0))

        if st == "expired":
            if qty > 0:
                expired_count += 1
                expired_val += qty * price
        elif st == "expiring_soon":
            expiring_soon_count += 1
            active_stock_qty += qty
            active_stock_val += qty * price
        else:
            active_stock_qty += qty
            active_stock_val += qty * price

    # Transfers
    total_transfers = await db["stock_transfer_requests"].count_documents({})
    completed_transfers = await db["stock_transfer_requests"].count_documents({"status": "completed"})

    # Customer requests
    total_requests = await db["customer_requests"].count_documents({})
    pending_requests = await db["customer_requests"].count_documents({"status": "pending"})

    return {
        "pharmacies": {
            "total": total_pharmacies,
            "verified": verified_pharmacies,
            "pending": pending_pharmacies
        },
        "users": {
            "total": total_users,
            "customers": customers
        },
        "inventory": {
            "total_medicines": total_medicines,
            "total_batches": total_batches,
            "active_units": active_stock_qty,
            "active_valuation": round(active_stock_val, 2),
            "expired_batches": expired_count,
            "expired_loss_value": round(expired_val, 2),
            "expiring_soon_batches": expiring_soon_count
        },
        "coordination": {
            "total_transfers": total_transfers,
            "completed_transfers": completed_transfers
        },
        "requests": {
            "total": total_requests,
            "pending": pending_requests
        }
    }


@router.get("/pharmacy/dashboard")
async def get_pharmacy_dashboard_stats(
    db = Depends(get_mongo_db),
    ph: dict = Depends(get_my_pharmacy)
):
    """Personalized operational overview for a specific pharmacy owner (MongoDB Atlas)."""
    today = date.today()
    today_str = today.isoformat()
    past_30d_str = (today - timedelta(days=30)).isoformat()
    pharm_id = ph.get("id")

    batches_cursor = db["medicine_batches"].find({"pharmacy_id": pharm_id})
    all_batches = []
    med_ids = set()
    async for b in batches_cursor:
        all_batches.append(b)
        if b.get("medicine_id"):
            med_ids.add(b.get("medicine_id"))

    meds_cursor = db["medicines"].find({"id": {"$in": list(med_ids)}})
    med_map = {}
    async for m in meds_cursor:
        med_map[m["id"]] = m

    total_stock_units = 0
    inventory_valuation = 0.0
    expired_units = 0
    expired_loss_val = 0.0
    expiring_soon_count = 0
    ok_count = 0
    category_distribution: dict[str, int] = {}
    med_active_stock: dict[int, int] = {}

    for b in all_batches:
        mid = b.get("medicine_id")
        m = med_map.get(mid, {})
        cat = m.get("category") or "Other"
        qty = b.get("quantity", 0)
        price = float(b.get("purchase_price", 0.0))

        exp_d = _parse_date(b.get("expiry_date"))
        st = expiry_status(exp_d, warning_days=30)

        if st == "expired":
            if qty > 0:
                expired_units += qty
                expired_loss_val += qty * price
        elif st == "expiring_soon":
            expiring_soon_count += 1
            if qty > 0:
                total_stock_units += qty
                inventory_valuation += qty * price
                category_distribution[cat] = category_distribution.get(cat, 0) + qty
                if mid:
                    med_active_stock[mid] = med_active_stock.get(mid, 0) + qty
        else:
            ok_count += 1
            if qty > 0:
                total_stock_units += qty
                inventory_valuation += qty * price
                category_distribution[cat] = category_distribution.get(cat, 0) + qty
                if mid:
                    med_active_stock[mid] = med_active_stock.get(mid, 0) + qty

    # Low-stock (1-10 units) & Out-of-stock (0 units) calculations
    low_stock_medicines = 0
    out_of_stock_medicines = 0
    for mid in med_ids:
        cur_qty = med_active_stock.get(mid, 0)
        if cur_qty == 0:
            out_of_stock_medicines += 1
        elif cur_qty <= 10:
            low_stock_medicines += 1

    # Incoming customer reservations
    pending_cust_requests = await db["customer_requests"].count_documents({
        "pharmacy_id": pharm_id,
        "status": "pending"
    })

    # Pending purchase orders
    pending_pos = await db["purchase_orders"].count_documents({
        "pharmacy_id": pharm_id,
        "status": {"$in": ["pending", "ordered"]}
    })

    # Active coordination requests
    active_transfers = await db["stock_transfer_requests"].count_documents({
        "$or": [
            {"from_pharmacy_id": pharm_id},
            {"to_pharmacy_id": pharm_id}
        ],
        "status": {"$in": ["recommended", "sender_approved", "receiver_approved", "compliance_checked"]}
    })

    # Sales Analytics: 30-day breakdown and today's sales
    sales_pipeline = [
        {
            "$match": {
                "pharmacy_id": pharm_id,
                "sale_date": {"$gte": past_30d_str}
            }
        },
        {
            "$group": {
                "_id": {"$substr": ["$sale_date", 0, 10]},
                "units": {"$sum": "$quantity_sold"},
                "revenue": {"$sum": {"$multiply": ["$quantity_sold", "$unit_price"]}}
            }
        },
        {"$sort": {"_id": 1}}
    ]
    sales_cur = await db["sales_history"].aggregate(sales_pipeline)
    sales_agg = await sales_cur.to_list(length=100)
    sales_trend = []
    monthly_sales_units = 0
    monthly_sales_revenue = 0.0
    today_sales_units = 0
    today_sales_revenue = 0.0

    for s in sales_agg:
        d = s["_id"]
        u = s.get("units", 0)
        r = float(s.get("revenue", 0.0))
        sales_trend.append({"date": d, "quantity": u, "revenue": round(r, 2)})
        monthly_sales_units += u
        monthly_sales_revenue += r
        if d == today_str:
            today_sales_units += u
            today_sales_revenue += r

    # Shortage Risk Evaluation
    sales_by_med = {}
    sales_med_cur = await db["sales_history"].aggregate([
        {"$match": {"pharmacy_id": pharm_id, "sale_date": {"$gte": past_30d_str}}},
        {"$group": {"_id": "$medicine_id", "total_qty": {"$sum": "$quantity_sold"}}}
    ])
    sales_med_agg = await sales_med_cur.to_list(length=1000)
    for s in sales_med_agg:
        if s.get("_id"):
            sales_by_med[s["_id"]] = s.get("total_qty", 0)

    high_risk_shortage_medicines = 0
    for mid in med_ids:
        cur_qty = med_active_stock.get(mid, 0)
        sold_30d = sales_by_med.get(mid, 0)
        burn_rate = sold_30d / 30.0
        if cur_qty == 0 or (burn_rate > 0 and (cur_qty / burn_rate) <= 3) or (cur_qty <= 5 and sold_30d > 0):
            high_risk_shortage_medicines += 1

    # Recent activities (unified 6 recent operational events)
    recent_activities = []
    recent_sales = await db["sales_history"].find({"pharmacy_id": pharm_id}).sort("created_at", -1).limit(4).to_list(length=4)
    for s in recent_sales:
        m = med_map.get(s.get("medicine_id"), {})
        med_name = m.get("name") if m else "Medicine"
        recent_activities.append({
            "type": "sale",
            "title": f"Sold {s.get('quantity_sold')}x {med_name}",
            "description": f"Customer: {s.get('customer_name') or 'Counter Sale'} • ₹{round(float(s.get('total_price', 0)), 2)}",
            "timestamp": s.get("created_at") or s.get("sale_date") or today_str,
            "link": "/pharmacy/sales"
        })

    recent_pos = await db["purchase_orders"].find({"pharmacy_id": pharm_id}).sort("id", -1).limit(3).to_list(length=3)
    for p in recent_pos:
        recent_activities.append({
            "type": "purchase_order",
            "title": f"Purchase Order {p.get('po_number')} ({str(p.get('status', 'pending')).upper()})",
            "description": f"Supplier: {p.get('supplier_name')} • ₹{round(float(p.get('total_amount', 0)), 2)}",
            "timestamp": p.get("created_at") or today_str,
            "link": "/pharmacy/purchase-orders"
        })

    recent_reqs = await db["customer_requests"].find({"pharmacy_id": pharm_id}).sort("id", -1).limit(3).to_list(length=3)
    for r in recent_reqs:
        m = med_map.get(r.get("medicine_id"), {})
        med_name = m.get("name") if m else "Medicine"
        recent_activities.append({
            "type": "reservation",
            "title": f"Reservation {r.get('reservation_code', 'Hold')} ({str(r.get('status', 'pending')).upper()})",
            "description": f"{r.get('quantity')}x {med_name} reserved by patient",
            "timestamp": r.get("created_at") or today_str,
            "link": "/pharmacy/requests"
        })

    recent_activities.sort(key=lambda x: str(x.get("timestamp")), reverse=True)
    recent_activities = recent_activities[:6]

    return {
        "pharmacy": {
            "id": pharm_id,
            "name": ph.get("name"),
            "status": ph.get("status"),
            "drug_license_no": ph.get("drug_license_no"),
            "city": ph.get("city")
        },
        "stats": {
            "total_medicines": len(med_ids),
            "total_available_stock_units": total_stock_units,
            "low_stock_medicines": low_stock_medicines,
            "out_of_stock_medicines": out_of_stock_medicines,
            "expiring_soon": expiring_soon_count,
            "expired_stock_quarantined": expired_units,
            "expired_loss_value": round(expired_loss_val, 2),
            "today_sales_units": today_sales_units,
            "today_sales_revenue": round(today_sales_revenue, 2),
            "monthly_sales_units": monthly_sales_units,
            "monthly_sales_revenue": round(monthly_sales_revenue, 2),
            "pending_customer_reservations": pending_cust_requests,
            "pending_purchase_orders": pending_pos,
            "high_risk_shortage_medicines": high_risk_shortage_medicines,
            "inventory_value": round(inventory_valuation, 2)
        },
        "stock": {
            "active_units": total_stock_units,
            "inventory_valuation": round(inventory_valuation, 2),
            "ok_batches": ok_count,
            "expiring_soon_batches": expiring_soon_count,
            "expired_units": expired_units,
            "expired_loss_value": round(expired_loss_val, 2)
        },
        "pending_actions": {
            "customer_requests": pending_cust_requests,
            "purchase_orders": pending_pos,
            "stock_transfers": active_transfers
        },
        "sales_trend": sales_trend,
        "category_distribution": [
            {"category": k, "units": v} for k, v in category_distribution.items()
        ],
        "recent_activities": recent_activities
    }
