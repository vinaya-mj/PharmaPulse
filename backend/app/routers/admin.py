import os
from datetime import datetime, timezone
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field

from app.core.deps import normalize_history, require_roles, resolve_doc_path, UserProxy
from app.core.security import hash_password
from app.db.mongodb import get_mongo_db, MongoDBManager
from app.schemas.auth import ActiveToggle, AdminUserCreate, PharmacyOut, UserOut, VerifyPharmacy
from app.services.audit_service import log_action
from app.services.document_storage import (
    has_persistent_or_local_doc,
    migrate_local_documents_to_gridfs,
    read_license_document,
)

router = APIRouter(prefix="/api/admin", tags=["admin"])
admin_only = require_roles("admin")


async def _format_pharmacy(p: dict, db, owner_map: dict[int, dict] | None = None) -> dict:
    has_doc = has_persistent_or_local_doc(p)
    doc_missing = bool((p.get("license_doc_name") or p.get("license_doc_path")) and not has_doc)
    ext = os.path.splitext(p.get("license_doc_name") or p.get("license_doc_path") or "")[1].lower() if has_doc else ""

    owner_user = None
    owner_id = p.get("owner_id")
    if owner_id:
        if owner_map is not None:
            owner_user = owner_map.get(owner_id)
        else:
            owner_user = await db["users"].find_one({"id": owner_id})

    return {
        "id": p.get("id"),
        "name": p.get("name"),
        "drug_license_no": p.get("drug_license_no"),
        "address": p.get("address"),
        "city": p.get("city"),
        "state": p.get("state") or "Karnataka",
        "district": p.get("district") or "Bengaluru Urban",
        "pincode": p.get("pincode") or "",
        "pharmacy_reg_no": p.get("pharmacy_reg_no") or "",
        "issuing_authority": p.get("issuing_authority") or "",
        "pharmacy_type": p.get("pharmacy_type") or "Retail Pharmacy",
        "license_valid_until": p.get("license_valid_until"),
        "license_doc_name": p.get("license_doc_name"),
        "license_doc_path": p.get("license_doc_path"),
        "license_doc_storage": p.get("license_doc_storage") or ("gridfs" if p.get("license_doc_gridfs_id") else "local"),
        "license_doc_size": p.get("license_doc_size"),
        "license_doc_uploaded_at": p.get("license_doc_uploaded_at"),
        "last_resubmission_notes": p.get("last_resubmission_notes"),
        "last_resubmitted_at": p.get("last_resubmitted_at"),
        "previous_documents": p.get("previous_documents") or [],
        "has_license_doc": has_doc,
        "has_document": has_doc,
        "doc_missing_from_storage": doc_missing,
        "document_url": f"/api/admin/pharmacies/{p.get('id')}/license-document" if has_doc else None,
        "document_ext": ext,
        "latitude": p.get("latitude", 12.9716),
        "longitude": p.get("longitude", 77.5946),
        "contact_phone": p.get("contact_phone"),
        "status": p.get("status"),
        "rejection_reason": p.get("rejection_reason"),
        "admin_notes": p.get("admin_notes"),
        "verified_at": p.get("verified_at"),
        "verified_by_id": p.get("verified_by_id"),
        "verification_history": normalize_history(p.get("verification_history")),
        "created_at": p.get("created_at"),
        "owner": {
            "id": owner_user.get("id"),
            "full_name": owner_user.get("full_name"),
            "email": owner_user.get("email"),
            "phone": owner_user.get("phone"),
        } if owner_user else None,
    }


@router.get("/pharmacies")
async def list_pharmacies(
    status: str | None = Query(default=None),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(admin_only),
):
    query_filter = {}
    if status:
        normalized = status.lower()
        if normalized == "pending":
            query_filter["status"] = {"$in": ["pending", "pending_verification"]}
        elif normalized == "verified":
            query_filter["status"] = {"$in": ["verified", "approved"]}
        else:
            query_filter["status"] = normalized

    pharmacies = await db["pharmacies"].find(query_filter).sort("id", -1).to_list(length=500)
    owner_ids = list({p["owner_id"] for p in pharmacies if p.get("owner_id")})
    owner_map: dict[int, dict] = {}
    if owner_ids:
        owners = await db["users"].find({"id": {"$in": owner_ids}}).to_list(length=len(owner_ids))
        owner_map = {u["id"]: u for u in owners if u.get("id") is not None}

    return [await _format_pharmacy(p, db, owner_map=owner_map) for p in pharmacies]


@router.get("/pharmacies/{pharmacy_id}")
async def get_pharmacy_details(
    pharmacy_id: int,
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(admin_only),
):
    pharmacy = await db["pharmacies"].find_one({"id": pharmacy_id})
    if not pharmacy:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pharmacy record not found")
    return await _format_pharmacy(pharmacy, db)


@router.get("/pharmacies/{pharmacy_id}/license-document")
async def get_license_document(
    pharmacy_id: int,
    download: bool = Query(False),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(admin_only),
):
    pharmacy = await db["pharmacies"].find_one({"id": pharmacy_id})
    if not pharmacy:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pharmacy record not found")

    doc_result = await read_license_document(db, pharmacy)
    if not doc_result:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "License document is unavailable in persistent storage. Ask the pharmacy owner to re-upload their licence document.",
        )

    file_bytes, filename, media_type = doc_result
    disposition = "attachment" if download else "inline"
    encoded_name = quote(filename)

    return Response(
        content=file_bytes,
        media_type=media_type,
        headers={
            "Content-Disposition": f"{disposition}; filename=\"{filename}\"; filename*=UTF-8''{encoded_name}",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/pharmacies/migrate-documents")
async def migrate_pharmacy_documents(
    db = Depends(get_mongo_db),
    admin: UserProxy = Depends(admin_only),
):
    summary = await migrate_local_documents_to_gridfs(db)
    await log_action(db, admin.id, "migrate_pharmacy_documents", "pharmacy", 0, summary)
    return summary


@router.post("/pharmacies/{pharmacy_id}/verify")
async def verify_pharmacy(
    pharmacy_id: int,
    data: VerifyPharmacy,
    db = Depends(get_mongo_db),
    admin: UserProxy = Depends(admin_only),
):
    pharmacy = await db["pharmacies"].find_one({"id": pharmacy_id})
    if not pharmacy:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pharmacy not found")

    target_status = data.status
    if not target_status:
        target_status = "approved" if data.approve else "rejected"

    target_status = target_status.lower()
    valid_statuses = {"approved", "rejected", "under_review", "additional_docs_required", "suspended"}
    if target_status not in valid_statuses:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            f"Invalid status '{target_status}'. Must be one of {valid_statuses}",
        )

    effective_reason = (data.reason or data.admin_notes or "").strip()
    if target_status in ("rejected", "additional_docs_required") and not effective_reason:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            f"A specific reason/instructions must be provided when status is '{target_status}'.",
        )

    now = datetime.now(timezone.utc)
    old_status = pharmacy.get("status")
    admin_notes_val = data.admin_notes or effective_reason
    rejection_val = effective_reason if target_status in ("rejected", "additional_docs_required") else None

    history = normalize_history(pharmacy.get("verification_history"))
    history.append({
        "from_status": old_status,
        "to_status": target_status,
        "admin_id": admin.id,
        "admin_name": admin.full_name,
        "reason": effective_reason,
        "admin_notes": admin_notes_val,
        "timestamp": now.isoformat(),
    })

    await db["pharmacies"].update_one(
        {"id": pharmacy_id},
        {"$set": {
            "status": target_status,
            "rejection_reason": rejection_val,
            "admin_notes": admin_notes_val,
            "verified_at": now.strftime("%Y-%m-%d %H:%M:%S.%f"),
            "verified_by_id": admin.id,
            "verification_history": history,
        }}
    )

    # In-app notification
    notification_titles = {
        "approved": "Pharmacy Verification Approved! 🎉",
        "rejected": "Pharmacy Application Rejected",
        "under_review": "Your Application is Under Active Review",
        "additional_docs_required": "Action Required: Additional Documents Requested",
        "suspended": "Pharmacy Account Suspended",
    }
    notification_messages = {
        "approved": f"Congratulations! {pharmacy.get('name')} has been verified by the state drugs administration. Pharmacy Owner Dashboard and stock management features are now unlocked.",
        "rejected": f"Your pharmacy application for {pharmacy.get('name')} was rejected. Reason: {data.reason or 'License criteria not met.'}",
        "under_review": f"Your application for {pharmacy.get('name')} is now being actively reviewed by state administrator {admin.full_name}.",
        "additional_docs_required": f"Please provide additional documentation for {pharmacy.get('name')}. Admin note: {data.reason}",
        "suspended": f"Your pharmacy account {pharmacy.get('name')} has been suspended by the administrator. Contact support for assistance.",
    }

    if pharmacy.get("owner_id"):
        notif_id = await MongoDBManager.get_next_id("notifications")
        await db["notifications"].insert_one({
            "id": notif_id,
            "user_id": pharmacy["owner_id"],
            "panel": "pharmacy",
            "category": "verification",
            "title": notification_titles.get(target_status, "Pharmacy Status Update"),
            "message": notification_messages.get(target_status, f"Status updated to {target_status}"),
            "link_url": "/pharmacy/dashboard",
            "is_read": 0,
            "created_at": now.strftime("%Y-%m-%d %H:%M:%S.%f")
        })

    await log_action(
        db,
        admin.id,
        f"pharmacy_verification_{target_status}",
        "pharmacy",
        pharmacy_id,
        {"status": target_status, "reason": data.reason, "notes": data.admin_notes},
    )

    updated = await db["pharmacies"].find_one({"id": pharmacy_id})
    return await _format_pharmacy(updated, db)


@router.get("/users")
async def list_users(
    role: str | None = Query(default=None, pattern="^(customer|pharmacy_owner|admin|state_admin|STATE_ADMIN)$"),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(admin_only),
):
    query_filter = {}
    if role:
        query_filter["role"] = role

    cursor = db["users"].find(query_filter).sort("id", 1)
    users = []
    async for u in cursor:
        users.append({
            "id": u.get("id"),
            "full_name": u.get("full_name"),
            "email": u.get("email"),
            "phone": u.get("phone"),
            "role": u.get("role"),
            "is_active": u.get("is_active", True),
            "created_at": u.get("created_at"),
            "pharmacy": None,
        })
    return users


@router.post("/users", status_code=201)
async def create_user(
    data: AdminUserCreate,
    db = Depends(get_mongo_db),
    admin: UserProxy = Depends(admin_only),
):
    clean_email = data.email.lower().strip()
    if await db["users"].find_one({"email": clean_email}):
        raise HTTPException(status.HTTP_409_CONFLICT, "A user with this email address already exists")

    next_id = await MongoDBManager.get_next_id("users")
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    new_user = {
        "id": next_id,
        "full_name": data.full_name.strip(),
        "email": clean_email,
        "phone": data.phone.strip() if data.phone else None,
        "password_hash": hash_password(data.password),
        "role": data.role,
        "is_active": True,
        "created_at": now_str,
    }
    await db["users"].insert_one(new_user)
    await log_action(db, admin.id, f"create_{data.role}", "user", next_id)

    return {
        "id": next_id,
        "full_name": new_user["full_name"],
        "email": new_user["email"],
        "phone": new_user["phone"],
        "role": new_user["role"],
        "is_active": new_user["is_active"],
        "created_at": new_user["created_at"],
        "pharmacy": None,
    }


@router.patch("/users/{user_id}/active")
async def set_user_active(
    user_id: int,
    data: ActiveToggle,
    db = Depends(get_mongo_db),
    admin: UserProxy = Depends(admin_only),
):
    user = await db["users"].find_one({"id": user_id})
    if not user:
        raise HTTPException(404, "User not found")
    if user["id"] == admin.id:
        raise HTTPException(400, "You cannot deactivate your own account")

    await db["users"].update_one(
        {"id": user_id},
        {"$set": {"is_active": data.is_active}}
    )

    await log_action(db, admin.id, "activate_user" if data.is_active else "deactivate_user", "user", user_id)
    updated = await db["users"].find_one({"id": user_id})
    return {
        "id": updated["id"],
        "full_name": updated["full_name"],
        "email": updated["email"],
        "phone": updated["phone"],
        "role": updated["role"],
        "is_active": updated["is_active"],
        "created_at": updated["created_at"],
        "pharmacy": None,
    }


@router.get("/audit-logs")
async def audit_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(200, ge=0, le=1000),
    db = Depends(get_mongo_db),
    _: UserProxy = Depends(admin_only),
):
    users = await db["users"].find({}).to_list(length=2000)
    users_map = {u.get("id"): u for u in users}

    cursor = db["audit_logs"].find({}).sort("id", -1).skip(skip)
    if limit and limit > 0:
        cursor = cursor.limit(limit)

    rows = []
    async for r in cursor:
        uid = r.get("user_id")
        u = users_map.get(uid) if uid else None
        action_str = str(r.get("action") or "")
        action_lower = action_str.lower()
        entity_str = str(r.get("entity") or "").lower()
        role_str = (u.get("role") if u else None) or "system"
        role_lower = role_str.lower()

        if any(tok in action_lower for tok in ("fail", "error", "reject", "denied")):
            log_status = "failed"
        else:
            log_status = "success"

        if "admin" in role_lower or "recall" in action_lower or "verify_pharmacy" in action_lower:
            panel = "admin"
        elif role_lower == "pharmacy_owner" or entity_str in ("batch", "medicine_batch", "invoice_upload", "pharmacy_prescriptions", "purchase_order"):
            panel = "pharmacy"
        elif role_lower == "customer" or entity_str in ("customer_request", "restock_subscription"):
            panel = "customer"
        else:
            panel = "system"

        rows.append({
            "id": r.get("id"),
            "user_id": uid,
            "user_name": u.get("full_name") if u else ("Anonymous / Guest" if uid is None else f"User #{uid}"),
            "user_email": u.get("email") if u else None,
            "user_role": role_str,
            "panel": panel,
            "status": log_status,
            "action": action_str,
            "entity": r.get("entity"),
            "entity_id": r.get("entity_id"),
            "details": r.get("details"),
            "created_at": r.get("created_at"),
        })
    return rows


class AdminNotificationSettings(BaseModel):
    pharmacy_approvals: bool = True
    medicine_recalls: bool = True
    security_notifications: bool = True
    stock_expiry_alerts: bool = True
    system_notifications: bool = True


class AdminPreferenceSettings(BaseModel):
    language: str = Field(default="en", max_length=10)
    date_format: str = Field(default="DD/MM/YYYY", pattern="^(DD/MM/YYYY|MM/DD/YYYY|YYYY-MM-DD)$")
    compact_tables: bool = False
    default_landing_tab: str = Field(default="dashboard", pattern="^(dashboard|verification|recalls|catalog)$")


class AdminSecuritySettings(BaseModel):
    session_timeout_minutes: int = Field(default=60, ge=15, le=480)


class AdminSettingsPayload(BaseModel):
    notifications: AdminNotificationSettings = AdminNotificationSettings()
    preferences: AdminPreferenceSettings = AdminPreferenceSettings()
    security: AdminSecuritySettings = AdminSecuritySettings()


def _default_admin_settings() -> dict:
    return {
        "notifications": AdminNotificationSettings().model_dump(),
        "preferences": AdminPreferenceSettings().model_dump(),
        "security": AdminSecuritySettings().model_dump(),
    }


@router.get("/settings")
async def get_admin_settings(
    db = Depends(get_mongo_db),
    admin: UserProxy = Depends(admin_only),
):
    doc = await db["admin_settings"].find_one({"user_id": admin.id})
    defaults = _default_admin_settings()
    if not doc:
        return defaults
    return {
        "notifications": {**defaults["notifications"], **(doc.get("notifications") or {})},
        "preferences": {**defaults["preferences"], **(doc.get("preferences") or {})},
        "security": {**defaults["security"], **(doc.get("security") or {})},
    }


@router.put("/settings")
async def update_admin_settings(
    data: AdminSettingsPayload,
    db = Depends(get_mongo_db),
    admin: UserProxy = Depends(admin_only),
):
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    payload = {
        "user_id": admin.id,
        "notifications": data.notifications.model_dump(),
        "preferences": data.preferences.model_dump(),
        "security": data.security.model_dump(),
        "updated_at": now_str,
    }
    await db["admin_settings"].update_one(
        {"user_id": admin.id},
        {"$set": payload},
        upsert=True,
    )
    await log_action(db, admin.id, "update_admin_settings", "admin_settings", admin.id)
    return {
        "notifications": payload["notifications"],
        "preferences": payload["preferences"],
        "security": payload["security"],
    }
