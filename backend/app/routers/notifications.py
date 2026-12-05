from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.deps import get_current_user, UserProxy
from app.db.mongodb import get_mongo_db, MongoDBManager

router = APIRouter(prefix="/api/notifications", tags=["notifications"])

PANEL_CATEGORIES = {
    "customer": {
        "availability", "restock", "order", "reservation",
        "medicine_request", "request_update", "customer",
        "support_ticket", "support_reply", "support_status"
    },
    "pharmacy": {
        "low_stock", "expiry", "customer_request", "inventory",
        "transfer", "reconciliation", "po", "dead_stock", "pharmacy",
        "support_ticket", "support_reply", "support_status"
    },
    "admin": {
        "registration", "verification", "document_verification",
        "approval", "rejection", "additional_docs", "recall",
        "compliance", "system", "admin",
        "support_ticket", "support_reply", "support_status"
    },
    "prediction": {
        "shortage", "expiry_risk", "stock_analysis", "demand_forecast",
        "ai_report", "prediction"
    },
}

CATEGORY_LINKS = {
    "reservation": "/my-requests",
    "order": "/my-requests",
    "request_update": "/my-requests",
    "medicine_request": "/my-requests",
    "availability": "/search",
    "restock": "/search",
    "customer": "/customer/dashboard",
    "customer_request": "/pharmacy/requests",
    "low_stock": "/pharmacy/inventory",
    "inventory": "/pharmacy/inventory",
    "expiry": "/pharmacy/dead-stock",
    "dead_stock": "/pharmacy/dead-stock",
    "transfer": "/pharmacy/coordination",
    "reconciliation": "/pharmacy/stock-reconciliation",
    "po": "/pharmacy/purchase-orders",
    "pharmacy": "/pharmacy/dashboard",
    "registration": "/admin/verification",
    "verification": "/admin/verification",
    "document_verification": "/admin/verification",
    "approval": "/admin/pharmacies",
    "rejection": "/admin/pharmacies",
    "additional_docs": "/admin/verification",
    "recall": "/admin/recalls",
    "compliance": "/admin/pharmacies",
    "system": "/admin/heatmap",
    "admin": "/admin/dashboard",
    "support_ticket": "/admin/support",
    "support_reply": "/customer/support",
    "support_status": "/customer/support",
    "shortage": "/pharmacy/shortages",
    "expiry_risk": "/pharmacy/expiry-reduction",
    "stock_analysis": "/pharmacy/forecast",
    "demand_forecast": "/pharmacy/forecast",
    "ai_report": "/pharmacy/forecast",
    "prediction": "/pharmacy/forecast",
}


def _is_panel_authorized(user: UserProxy, panel: str | None) -> bool:
    if not panel:
        return True
    panel_clean = panel.strip().lower()
    user_role = (user.role or "").lower()
    is_admin = user_role in ("admin", "state_admin")
    is_pharmacy = user_role == "pharmacy_owner"

    if panel_clean == "admin":
        return is_admin
    if panel_clean == "pharmacy":
        return is_pharmacy or is_admin
    if panel_clean == "prediction":
        return is_pharmacy or is_admin
    if panel_clean == "customer":
        return True
    return True


def _resolve_link(panel: str | None, category: str, existing_link: str | None) -> str:
    if existing_link:
        return existing_link
    cat_lower = (category or "").lower()
    if cat_lower in CATEGORY_LINKS:
        return CATEGORY_LINKS[cat_lower]
    if panel == "customer":
        return "/customer/dashboard"
    if panel == "pharmacy":
        return "/pharmacy/dashboard"
    if panel == "admin":
        return "/admin/dashboard"
    if panel == "prediction":
        return "/pharmacy/forecast"
    return "/customer/dashboard"


def _format_notification_time(dt_str) -> dict:
    if not dt_str:
        now = datetime.now(timezone.utc)
        return {
            "formatted_date": now.strftime("%d %b %Y"),
            "formatted_time": now.strftime("%I:%M %p"),
            "formatted_datetime": now.strftime("%d %b %Y, %I:%M %p"),
        }
    try:
        dt = datetime.fromisoformat(dt_str) if isinstance(dt_str, str) else dt_str
        return {
            "formatted_date": dt.strftime("%d %b %Y"),
            "formatted_time": dt.strftime("%I:%M %p"),
            "formatted_datetime": dt.strftime("%d %b %Y, %I:%M %p"),
        }
    except Exception:
        return {
            "formatted_date": str(dt_str)[:10],
            "formatted_time": "",
            "formatted_datetime": str(dt_str),
        }


def _build_strict_panel_query(panel: str | None) -> dict:
    if not panel:
        return {}
    panel_clean = panel.strip().lower()
    valid_categories = list(PANEL_CATEGORIES.get(panel_clean, set()))

    return {
        "$or": [
            {"panel": panel_clean},
            {
                "$and": [
                    {"$or": [{"panel": None}, {"panel": ""}]},
                    {"category": {"$in": valid_categories}}
                ]
            }
        ]
    }


@router.get("")
async def list_notifications(
    panel: str | None = Query(None, description="Filter by panel: customer, pharmacy, admin, prediction"),
    unread_only: bool = False,
    limit: int = Query(50, ge=1, le=200),
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(get_current_user),
):
    val_limit = int(limit.default if hasattr(limit, "default") else (limit or 50))
    if panel and not _is_panel_authorized(user, panel):
        return []

    q = {"user_id": user.id}
    panel_q = _build_strict_panel_query(panel)
    if panel_q:
        q.update(panel_q)

    if unread_only:
        q["$or"] = [{"is_read": False}, {"is_read": 0}]

    cursor = db["notifications"].find(q).sort("id", -1).limit(val_limit)
    rows = []
    async for r in cursor:
        time_info = _format_notification_time(r.get("created_at"))
        rows.append({
            "id": r.get("id"),
            "panel": r.get("panel") or (panel.lower() if panel else "customer"),
            "category": r.get("category"),
            "title": r.get("title"),
            "message": r.get("message"),
            "link_url": _resolve_link(r.get("panel") or panel, r.get("category"), r.get("link_url")),
            "is_read": bool(r.get("is_read", False)),
            "email_sent": bool(r.get("email_sent", False)),
            "created_at": r.get("created_at"),
            "formatted_date": time_info["formatted_date"],
            "formatted_time": time_info["formatted_time"],
            "formatted_datetime": time_info["formatted_datetime"],
        })
    return rows


@router.get("/unread-count")
async def unread_count(
    panel: str | None = Query(None, description="Filter by panel: customer, pharmacy, admin, prediction"),
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(get_current_user),
):
    if panel and not _is_panel_authorized(user, panel):
        return {"panel": panel.lower(), "unread_count": 0}

    q = {"user_id": user.id, "$or": [{"is_read": False}, {"is_read": 0}]}
    panel_q = _build_strict_panel_query(panel)
    if panel_q:
        q.update(panel_q)

    count = await db["notifications"].count_documents(q)
    return {"panel": panel.lower() if panel else "all", "unread_count": count}


@router.patch("/{notification_id}/read")
async def mark_read(
    notification_id: int,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(get_current_user),
):
    notif = await db["notifications"].find_one({"id": notification_id})
    if not notif or notif.get("user_id") != user.id:
        raise HTTPException(404, "Notification not found")

    await db["notifications"].update_one(
        {"id": notification_id},
        {"$set": {"is_read": 1}}
    )
    return {"id": notification_id, "is_read": True}


@router.post("/read-all")
async def mark_all_read(
    panel: str | None = Query(None),
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(get_current_user),
):
    q = {"user_id": user.id}
    if panel:
        if not _is_panel_authorized(user, panel):
            return {"message": "Unauthorized for this panel."}
        panel_q = _build_strict_panel_query(panel)
        if panel_q:
            q.update(panel_q)

    await db["notifications"].update_many(q, {"$set": {"is_read": 1}})
    return {"message": f"All {panel or ''} notifications marked as read"}


@router.delete("/{notification_id}")
async def delete_notification(
    notification_id: int,
    db = Depends(get_mongo_db),
    user: UserProxy = Depends(get_current_user),
):
    notif = await db["notifications"].find_one({"id": notification_id})
    if not notif or notif.get("user_id") != user.id:
        raise HTTPException(404, "Notification not found")

    await db["notifications"].delete_one({"id": notification_id})
    return {"message": "Notification deleted"}
