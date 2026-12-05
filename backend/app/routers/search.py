import re
from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.deps import require_roles, UserProxy
from app.db.mongodb import get_mongo_db
from app.services.geo import haversine_km

router = APIRouter(prefix="/api/search", tags=["search"])

NOTICE = (
    "Stock information is indicative and updated in real time by licensed pharmacies. "
    "Please confirm availability with the pharmacy before travelling. "
    "Schedule H/H1 and prescription medicines require a valid physical or digital prescription."
)


def _parse_date(d) -> date:
    if isinstance(d, date):
        return d
    if isinstance(d, datetime):
        return d.date()
    if isinstance(d, str):
        return date.fromisoformat(d.split("T")[0])
    return date.today()


@router.get("/medicines")
async def search_medicines(
    q: str | None = Query(default=None, max_length=100),
    category: str | None = Query(default=None),
    in_stock_only: bool = Query(default=False),
    sort: str = Query(default="relevance", pattern="^(relevance|distance|price_low|price_high|name|stock)$"),
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
    limit: int = Query(default=100, ge=1, le=500),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("customer")),
):
    clean_q = str(q or "").strip()
    clean_cat = str(category or "").strip()
    clean_in_stock = bool(in_stock_only)
    today = date.today().isoformat()

    med_filter = {}
    if clean_q:
        safe_q = re.escape(clean_q)
        tokens = [re.escape(t.strip()) for t in clean_q.split() if len(t.strip()) > 1]
        if len(tokens) > 1:
            token_and = [{"$or": [
                {"name": {"$regex": tok, "$options": "i"}},
                {"brand": {"$regex": tok, "$options": "i"}},
                {"composition": {"$regex": tok, "$options": "i"}},
                {"category": {"$regex": tok, "$options": "i"}},
                {"strength": {"$regex": tok, "$options": "i"}},
            ]} for tok in tokens]
            med_filter["$or"] = [
                {"name": {"$regex": safe_q, "$options": "i"}},
                {"brand": {"$regex": safe_q, "$options": "i"}},
                {"composition": {"$regex": safe_q, "$options": "i"}},
                {"$and": token_and}
            ]
        else:
            med_filter["$or"] = [
                {"name": {"$regex": safe_q, "$options": "i"}},
                {"brand": {"$regex": safe_q, "$options": "i"}},
                {"composition": {"$regex": safe_q, "$options": "i"}},
                {"category": {"$regex": safe_q, "$options": "i"}},
                {"strength": {"$regex": safe_q, "$options": "i"}},
            ]

    if clean_cat and clean_cat.lower() != "all":
        med_filter["category"] = {"$regex": re.escape(clean_cat), "$options": "i"}

    cursor = db["medicines"].find(med_filter).sort("name", 1).limit(limit)
    meds = []
    med_ids = []
    all_categories_set = set()
    async for m in cursor:
        meds.append(m)
        med_ids.append(m["id"])
        if m.get("category"):
            all_categories_set.add(m["category"])

    # Fetch active batches for these medicines in verified pharmacies
    # 1. Fetch approved pharmacies
    approved_pharms_cursor = db["pharmacies"].find({"status": {"$in": ["verified", "approved"]}})
    pharms_map = {}
    async for p in approved_pharms_cursor:
        pharms_map[p["id"]] = p

    # 2. Fetch unexpired, non-recalled batches
    batches_cursor = db["medicine_batches"].find({
        "medicine_id": {"$in": med_ids},
        "quantity": {"$gt": 0},
        "expiry_date": {"$gt": today},
        "pharmacy_id": {"$in": list(pharms_map.keys())},
        "is_recalled": {"$nin": [True, 1]},
    })

    batch_by_med = {}
    async for b in batches_cursor:
        mid = b["medicine_id"]
        batch_by_med.setdefault(mid, []).append(b)

    results = []
    for m in meds:
        batches = batch_by_med.get(m["id"], [])
        per: dict[int, dict] = {}

        for b in batches:
            p = pharms_map.get(b["pharmacy_id"])
            if not p:
                continue

            dist = (
                haversine_km(lat, lng, p.get("latitude"), p.get("longitude"))
                if isinstance(lat, (int, float)) and isinstance(lng, (int, float))
                else None
            )

            pid = p["id"]
            selling_price = float(b.get("selling_price", 0.0))
            exp_date_str = str(b.get("expiry_date", ""))
            updated_at_str = str(b.get("updated_at", ""))

            entry = per.setdefault(
                pid,
                {
                    "pharmacy_id": pid,
                    "name": p.get("name"),
                    "address": p.get("address"),
                    "city": p.get("city"),
                    "contact_phone": p.get("contact_phone"),
                    "latitude": p.get("latitude"),
                    "longitude": p.get("longitude"),
                    "available_quantity": 0,
                    "selling_price": selling_price,
                    "min_price": selling_price,
                    "max_price": selling_price,
                    "earliest_expiry": exp_date_str,
                    "batches_count": 0,
                    "last_updated": updated_at_str,
                    "distance_km": dist,
                },
            )

            entry["available_quantity"] += b.get("quantity", 0)
            entry["batches_count"] += 1
            if selling_price < entry["min_price"]:
                entry["min_price"] = selling_price
                entry["selling_price"] = selling_price
            if selling_price > entry["max_price"]:
                entry["max_price"] = selling_price
            if exp_date_str and exp_date_str < entry["earliest_expiry"]:
                entry["earliest_expiry"] = exp_date_str
            if updated_at_str > entry["last_updated"]:
                entry["last_updated"] = updated_at_str

        pharmacies = list(per.values())
        for p_info in pharmacies:
            p_qty = p_info["available_quantity"]
            p_info["status"] = "in_stock" if p_qty >= 10 else ("low_stock" if p_qty > 0 else "out_of_stock")

        pharmacies.sort(key=lambda x: (x["distance_km"] is None, x["distance_km"] or 0))

        total_qty = sum(p["available_quantity"] for p in pharmacies)
        all_prices = [p["selling_price"] for p in pharmacies if p.get("selling_price") is not None]
        min_p = min(all_prices) if all_prices else None
        max_p = max(all_prices) if all_prices else None
        earliest_exp = min((p["earliest_expiry"] for p in pharmacies), default=None)
        med_status = "in_stock" if total_qty >= 10 else ("low_stock" if total_qty > 0 else "out_of_stock")

        if clean_in_stock and total_qty <= 0:
            continue

        results.append({
            "medicine": {
                "id": m.get("id"),
                "name": m.get("name"),
                "brand": m.get("brand"),
                "composition": m.get("composition"),
                "category": m.get("category"),
                "strength": m.get("strength"),
                "requires_prescription": bool(m.get("requires_prescription", False)),
                "cold_chain": bool(m.get("cold_chain", False)),
                "transferable": bool(m.get("transferable", True)),
                "total_stock": total_qty,
                "in_stock": total_qty > 0,
                "pharmacies_count": len(pharmacies),
                "min_price": min_p,
                "max_price": max_p,
                "earliest_expiry": earliest_exp,
                "status": med_status,
            },
            "pharmacies": pharmacies,
        })

    if sort == "distance":
        results.sort(
            key=lambda r: (
                not r["pharmacies"],
                r["pharmacies"][0]["distance_km"] is None if r["pharmacies"] else True,
                r["pharmacies"][0]["distance_km"] if r["pharmacies"] else 99999,
            )
        )
    elif sort == "price_low":
        results.sort(key=lambda r: (r["medicine"]["min_price"] is None, r["medicine"]["min_price"] or 99999))
    elif sort == "price_high":
        results.sort(key=lambda r: (r["medicine"]["max_price"] is None, -(r["medicine"]["max_price"] or 0)))
    elif sort == "stock":
        results.sort(key=lambda r: -r["medicine"]["total_stock"])
    elif sort == "name":
        results.sort(key=lambda r: r["medicine"]["name"].lower())
    else:
        results.sort(key=lambda r: (r["medicine"]["total_stock"] <= 0, -r["medicine"]["total_stock"]))

    return {
        "results": results,
        "total_count": len(results),
        "notice": NOTICE,
        "categories": sorted(list(all_categories_set)),
    }


@router.get("/medicines/{medicine_id}")
async def get_medicine_details(
    medicine_id: int,
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("customer")),
):
    today = date.today().isoformat()
    m = await db["medicines"].find_one({"id": medicine_id})
    if not m:
        raise HTTPException(404, "Medicine not found in catalogue")

    # Fetch approved pharmacies
    approved_pharms_cursor = db["pharmacies"].find({"status": {"$in": ["verified", "approved"]}})
    pharms_map = {}
    async for p in approved_pharms_cursor:
        pharms_map[p["id"]] = p

    # Fetch active unexpired batches for this medicine
    batches_cursor = db["medicine_batches"].find({
        "medicine_id": medicine_id,
        "quantity": {"$gt": 0},
        "expiry_date": {"$gt": today},
        "pharmacy_id": {"$in": list(pharms_map.keys())}
    })

    pharmacies_dict = {}
    manufacturers_set = set()
    async for b in batches_cursor:
        p = pharms_map.get(b["pharmacy_id"])
        if not p:
            continue
        if b.get("manufacturer"):
            manufacturers_set.add(b["manufacturer"])

        pid = p["id"]
        dist = (
            haversine_km(lat, lng, p.get("latitude"), p.get("longitude"))
            if isinstance(lat, (int, float)) and isinstance(lng, (int, float))
            else None
        )
        selling_price = float(b.get("selling_price", 0.0))
        exp_date_str = str(b.get("expiry_date", ""))

        entry = pharmacies_dict.setdefault(
            pid,
            {
                "pharmacy_id": pid,
                "name": p.get("name"),
                "address": p.get("address"),
                "city": p.get("city"),
                "contact_phone": p.get("contact_phone"),
                "latitude": p.get("latitude"),
                "longitude": p.get("longitude"),
                "available_quantity": 0,
                "selling_price": selling_price,
                "min_price": selling_price,
                "max_price": selling_price,
                "earliest_expiry": exp_date_str,
                "batches_count": 0,
                "distance_km": dist,
            }
        )
        entry["available_quantity"] += b.get("quantity", 0)
        entry["batches_count"] += 1
        if selling_price < entry["min_price"]:
            entry["min_price"] = selling_price
            entry["selling_price"] = selling_price
        if selling_price > entry["max_price"]:
            entry["max_price"] = selling_price
        if exp_date_str and exp_date_str < entry["earliest_expiry"]:
            entry["earliest_expiry"] = exp_date_str

    pharmacies = list(pharmacies_dict.values())
    for p_info in pharmacies:
        p_qty = p_info["available_quantity"]
        p_info["status"] = "in_stock" if p_qty >= 10 else ("low_stock" if p_qty > 0 else "out_of_stock")

    pharmacies.sort(key=lambda x: (x["selling_price"] or 99999))

    total_qty = sum(p["available_quantity"] for p in pharmacies)
    all_prices = [p["selling_price"] for p in pharmacies if p.get("selling_price") is not None]
    min_p = min(all_prices) if all_prices else None
    max_p = max(all_prices) if all_prices else None
    earliest_exp = min((p["earliest_expiry"] for p in pharmacies), default=None)
    mfr = ", ".join(sorted(list(manufacturers_set))) if manufacturers_set else (m.get("brand") or "Standard Pharma")

    return {
        "medicine": {
            "id": m.get("id"),
            "name": m.get("name"),
            "brand": m.get("brand"),
            "generic_name": m.get("generic_name") or m.get("name"),
            "composition": m.get("composition"),
            "category": m.get("category"),
            "dosage_form": m.get("dosage_form") or "Tablet",
            "strength": m.get("strength"),
            "manufacturer": mfr,
            "requires_prescription": bool(m.get("requires_prescription", False)),
            "cold_chain": bool(m.get("cold_chain", False)),
            "transferable": bool(m.get("transferable", True)),
            "total_stock": total_qty,
            "in_stock": total_qty > 0,
            "pharmacies_count": len(pharmacies),
            "min_price": min_p,
            "max_price": max_p,
            "earliest_expiry": earliest_exp,
            "status": "in_stock" if total_qty >= 10 else ("low_stock" if total_qty > 0 else "out_of_stock"),
        },
        "pharmacies": pharmacies,
    }


@router.get("/suggestions")
async def get_suggestions(
    q: str = Query(default="", max_length=100),
    limit: int = Query(default=10, ge=1, le=50),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("customer")),
):
    clean_q = str(q or "").strip()
    today = date.today().isoformat()

    med_filter = {}
    if clean_q:
        safe_q = re.escape(clean_q)
        med_filter["$or"] = [
            {"name": {"$regex": safe_q, "$options": "i"}},
            {"brand": {"$regex": safe_q, "$options": "i"}},
            {"composition": {"$regex": safe_q, "$options": "i"}},
            {"category": {"$regex": safe_q, "$options": "i"}},
        ]

    cursor = db["medicines"].find(med_filter).sort("name", 1).limit(limit * 2)
    meds = []
    med_ids = []
    async for m in cursor:
        meds.append(m)
        med_ids.append(m["id"])

    # Check verified pharmacies & stock
    approved_pharms = await db["pharmacies"].distinct("id", {"status": {"$in": ["verified", "approved"]}})
    batches_cursor = db["medicine_batches"].find({
        "medicine_id": {"$in": med_ids},
        "quantity": {"$gt": 0},
        "expiry_date": {"$gt": today},
        "pharmacy_id": {"$in": approved_pharms}
    })

    stock_map = {}
    async for b in batches_cursor:
        stock_map[b["medicine_id"]] = stock_map.get(b["medicine_id"], 0) + b.get("quantity", 0)

    suggestions = []
    for m in meds:
        total_stock = stock_map.get(m["id"], 0)
        match_field = "name"
        if clean_q:
            cq = clean_q.lower()
            if m.get("brand") and cq in m["brand"].lower():
                match_field = "brand"
            elif m.get("composition") and cq in m["composition"].lower():
                match_field = "composition"
            elif m.get("category") and cq in m["category"].lower():
                match_field = "category"

        suggestions.append({
            "id": m.get("id"),
            "name": m.get("name"),
            "brand": m.get("brand"),
            "composition": m.get("composition"),
            "category": m.get("category"),
            "strength": m.get("strength"),
            "requires_prescription": bool(m.get("requires_prescription", False)),
            "total_stock": total_stock,
            "in_stock": total_stock > 0,
            "match_field": match_field,
        })
        if len(suggestions) >= limit:
            break

    return {"suggestions": suggestions}


@router.get("/categories")
async def get_categories(
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(require_roles("customer")),
):
    today = date.today().isoformat()
    distinct_categories = await db["medicines"].distinct("category")
    approved_pharms = await db["pharmacies"].distinct("id", {"status": {"$in": ["verified", "approved"]}})

    categories = []
    for cat in distinct_categories:
        if not cat:
            continue
        total_meds = await db["medicines"].count_documents({"category": cat})
        med_ids = await db["medicines"].distinct("id", {"category": cat})
        in_stock_med_ids = await db["medicine_batches"].distinct(
            "medicine_id",
            {
                "medicine_id": {"$in": med_ids},
                "quantity": {"$gt": 0},
                "expiry_date": {"$gt": today},
                "pharmacy_id": {"$in": approved_pharms}
            }
        )
        categories.append({
            "name": cat,
            "total_medicines": total_meds,
            "in_stock_medicines": len(in_stock_med_ids),
        })

    categories.sort(key=lambda x: -x["total_medicines"])
    return {"categories": categories}
