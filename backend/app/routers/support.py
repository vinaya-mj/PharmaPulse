"""Support & Enquiry Ticket System router for PharmaPulse (MongoDB Atlas)."""
from datetime import datetime, timezone
from pathlib import Path
import re
import secrets
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, EmailStr, Field

from pymongo import ReturnDocument

from app.core.config import settings
from app.core.deps import (
    ADMIN_ROLES,
    UserProxy,
    get_optional_user,
    require_roles,
)
from app.db.mongodb import MongoDBManager, get_mongo_db
from app.services.audit_service import log_action
from app.services.notification_service import create_notification

router = APIRouter(prefix="/api/support", tags=["Support & Help"])

# Legacy public categories (kept for public SupportPage.jsx compatibility)
SUPPORT_CATEGORIES = [
    "Login & Registration Help",
    "Pharmacy Verification & License",
    "Medicine Search & Availability",
    "Inventory & Batch Management",
    "AI Shortage Prediction & Forecasting",
    "Technical Issues & Bug Reports",
    "General Inquiry & Feedback",
]

CUSTOMER_ENQUIRY_CATEGORIES = [
    "Medicine availability issue",
    "Incorrect medicine information",
    "Prescription upload or OCR problem",
    "Pharmacy-related complaint",
    "Login or account problem",
    "Website functionality issue",
    "General enquiry",
    "Suggestion or feedback",
]

PHARMACY_ENQUIRY_CATEGORIES = [
    "Inventory & stock management issue",
    "Medicine batch or expiry issue",
    "OCR or invoice scanning problem",
    "Pharmacy verification & licence query",
    "Medicine recall issue",
    "AI prediction or forecast question",
    "Account or portal issue",
    "General support request",
]

TICKET_STATUSES = [
    "New",
    "In Progress",
    "Waiting for User",
    "Resolved",
    "Closed",
]

TICKET_PRIORITIES = [
    "Low",
    "Medium",
    "High",
    "Urgent",
]

ALLOWED_ATTACHMENT_EXTS = {
    ".png", ".jpg", ".jpeg", ".webp", ".pdf", ".txt", ".csv", ".doc", ".docx"
}
MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_ATTACHMENTS_PER_MESSAGE = 5


def _now_str() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")


def _support_upload_root() -> Path:
    root = settings.effective_upload_dir / "support"
    root.mkdir(parents=True, exist_ok=True)
    return root.resolve()


def _sanitize_filename(name: str | None) -> str:
    base = Path(name or "attachment").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    return cleaned[:120] or "attachment"


async def _save_attachments(ticket_id: str, files: list[UploadFile] | None) -> list[dict]:
    if not files:
        return []
    valid_files = [f for f in files if f and f.filename]
    if len(valid_files) > MAX_ATTACHMENTS_PER_MESSAGE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You can upload at most {MAX_ATTACHMENTS_PER_MESSAGE} files per message.",
        )

    root = _support_upload_root()
    ticket_dir = (root / ticket_id).resolve()
    if root not in ticket_dir.parents and ticket_dir != root:
        raise HTTPException(status_code=400, detail="Invalid ticket directory path.")
    ticket_dir.mkdir(parents=True, exist_ok=True)

    saved = []
    for f in valid_files:
        orig_name = _sanitize_filename(f.filename)
        ext = Path(orig_name).suffix.lower()
        if ext not in ALLOWED_ATTACHMENT_EXTS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_ATTACHMENT_EXTS))}",
            )

        content = await f.read()
        if len(content) == 0:
            raise HTTPException(status_code=400, detail=f"Uploaded file '{orig_name}' is empty.")
        if len(content) > MAX_ATTACHMENT_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File '{orig_name}' exceeds the 5 MB size limit.",
            )

        att_id = uuid.uuid4().hex[:12]
        stored_name = f"{att_id}_{orig_name}"
        dest = (ticket_dir / stored_name).resolve()
        if ticket_dir not in dest.parents:
            raise HTTPException(status_code=400, detail="Invalid attachment path.")

        with open(dest, "wb") as out:
            out.write(content)

        saved.append({
            "id": att_id,
            "filename": orig_name,
            "stored_name": stored_name,
            "relative_path": f"{ticket_id}/{stored_name}",
            "content_type": f.content_type or "application/octet-stream",
            "size_bytes": len(content),
            "uploaded_at": _now_str(),
        })
    return saved


async def _get_owner_pharmacy(db, user_id: int) -> dict | None:
    return await db["pharmacies"].find_one({
        "$or": [{"owner_id": user_id}, {"user_id": user_id}]
    })


def _is_admin_user(user: UserProxy | None) -> bool:
    if not user or not user.role:
        return False
    return user.role in ADMIN_ROLES or user.role.lower() in {"admin", "state_admin"}


def _serialize_attachment(ticket_id: str, att: dict) -> dict:
    return {
        "id": att.get("id"),
        "filename": att.get("filename"),
        "content_type": att.get("content_type", "application/octet-stream"),
        "size_bytes": att.get("size_bytes", 0),
        "uploaded_at": str(att.get("uploaded_at") or ""),
        "download_url": f"/api/support/enquiries/{ticket_id}/attachments/{att.get('id')}",
    }


def _serialize_ticket(doc: dict, include_details: bool = True) -> dict:
    ticket_id = doc.get("ticket_id") or f"PP-{doc.get('id', 0)}"
    messages_raw = doc.get("messages") or []
    messages = []
    for m in messages_raw:
        messages.append({
            "id": m.get("id"),
            "sender_id": m.get("sender_id"),
            "sender_role": m.get("sender_role"),
            "sender_name": m.get("sender_name"),
            "body": m.get("body", ""),
            "message_type": m.get("message_type", "reply"),
            "attachments": [
                _serialize_attachment(ticket_id, a)
                for a in (m.get("attachments") or [])
            ],
            "created_at": str(m.get("created_at") or ""),
        })

    all_attachments = [
        _serialize_attachment(ticket_id, a)
        for a in (doc.get("attachments") or [])
    ]

    result = {
        "id": doc.get("id"),
        "ticket_id": ticket_id,
        "user_id": doc.get("user_id"),
        "user_role": doc.get("user_role") or "customer",
        "submitter_name": doc.get("submitter_name") or doc.get("name") or "User",
        "submitter_email": doc.get("submitter_email") or doc.get("email") or "",
        "submitter_phone": doc.get("submitter_phone") or "",
        "pharmacy_id": doc.get("pharmacy_id"),
        "pharmacy_name": doc.get("pharmacy_name"),
        "pharmacy_license": doc.get("pharmacy_license"),
        "category": doc.get("category") or "",
        "subject": doc.get("subject") or "",
        "description": doc.get("description") or doc.get("message") or "",
        "status": doc.get("status") or "New",
        "priority": doc.get("priority") or "Medium",
        "message_count": len(messages),
        "attachment_count": len(all_attachments),
        "last_reply_by": doc.get("last_reply_by"),
        "last_reply_at": str(doc.get("last_reply_at") or ""),
        "created_at": str(doc.get("created_at") or ""),
        "updated_at": str(doc.get("updated_at") or doc.get("created_at") or ""),
    }
    if include_details:
        result["messages"] = messages
        result["attachments"] = all_attachments
        result["activity_history"] = [
            {
                "action": act.get("action"),
                "actor_role": act.get("actor_role"),
                "actor_name": act.get("actor_name"),
                "details": act.get("details"),
                "created_at": str(act.get("created_at") or ""),
            }
            for act in (doc.get("activity_history") or [])
        ]
    return result


async def _notify_admins(db, title: str, message: str, category: str = "support_ticket"):
    cursor = db["users"].find({
        "role": {"$in": ["admin", "state_admin", "STATE_ADMIN"]},
        "is_active": {"$ne": False},
    })
    async for admin_doc in cursor:
        admin_id = admin_doc.get("id")
        if admin_id is not None:
            await create_notification(
                db=db,
                user_id=admin_id,
                category=category,
                title=title,
                message=message,
                send_email=True,
                panel="admin",
                link_url="/admin/support",
            )


async def _check_ticket_access(db, doc: dict, user: UserProxy) -> None:
    if _is_admin_user(user):
        return
    if doc.get("user_id") == user.id:
        return
    if (user.role or "").lower() == "pharmacy_owner":
        ph = await _get_owner_pharmacy(db, user.id)
        if ph and doc.get("pharmacy_id") is not None and doc.get("pharmacy_id") == ph.get("id"):
            return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to access this support ticket.",
    )


# ---------------------------------------------------------------------------
# Legacy Public Endpoints (kept intact for public SupportPage.jsx)
# ---------------------------------------------------------------------------

class SupportTicketCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    category: str = Field(..., min_length=2, max_length=80)
    subject: str = Field(..., min_length=3, max_length=200)
    message: str = Field(..., min_length=10, max_length=4000)


@router.get("/categories")
def get_categories():
    """Returns list of official support issue categories."""
    return {"categories": SUPPORT_CATEGORIES}


@router.post("/tickets", status_code=status.HTTP_201_CREATED)
async def submit_ticket(
    payload: SupportTicketCreate,
    db=Depends(get_mongo_db),
):
    """Submits a public support request and stores it in MongoDB Atlas."""
    ticket_code = f"PP-SUP-{secrets.token_hex(3).upper()}"
    next_id = await MongoDBManager.get_next_id("support_tickets")
    now_str = _now_str()

    doc = {
        "id": next_id,
        "ticket_id": ticket_code,
        "name": payload.name.strip(),
        "email": payload.email.lower().strip(),
        "category": payload.category.strip(),
        "subject": payload.subject.strip(),
        "message": payload.message.strip(),
        "status": "open",
        "created_at": now_str,
    }
    await db["support_tickets"].insert_one(doc)

    return {
        "status": "success",
        "ticket_id": ticket_code,
        "message": f"Support request submitted successfully under reference {ticket_code}. Our technical team has been notified.",
        "ticket": {
            "ticket_id": ticket_code,
            "name": doc["name"],
            "email": doc["email"],
            "category": doc["category"],
            "subject": doc["subject"],
            "status": doc["status"],
            "created_at": doc["created_at"],
        },
    }


@router.get("/tickets")
async def list_tickets(
    email: str | None = None,
    user: UserProxy | None = Depends(get_optional_user),
    db=Depends(get_mongo_db),
):
    """Lists legacy public support tickets. Non-admins can only view their own tickets by email."""
    is_admin = _is_admin_user(user)
    q = {}

    if not is_admin:
        target_email = email or (user.email if user else None)
        if not target_email:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email parameter required to view your support tickets.",
            )
        q["email"] = target_email.lower().strip()

    cursor = db["support_tickets"].find(q).sort("id", -1).limit(100)
    tickets = []
    async for t in cursor:
        created_at_val = t.get("created_at")
        tickets.append({
            "id": t.get("id"),
            "ticket_id": t.get("ticket_id"),
            "name": t.get("name"),
            "email": t.get("email"),
            "category": t.get("category"),
            "subject": t.get("subject"),
            "message": t.get("message"),
            "status": t.get("status"),
            "created_at": str(created_at_val) if created_at_val else "",
        })

    return {"tickets": tickets}


# ---------------------------------------------------------------------------
# Authenticated Role-Scoped Enquiry & Support Ticket System
# ---------------------------------------------------------------------------

@router.get("/meta")
async def get_support_meta(
    user: UserProxy = Depends(require_roles("customer", "pharmacy_owner", "admin", "state_admin")),
):
    """Returns role-appropriate enquiry categories, statuses, and priorities."""
    role_lower = (user.role or "").lower()
    if role_lower == "customer":
        categories = CUSTOMER_ENQUIRY_CATEGORIES
    elif role_lower == "pharmacy_owner":
        categories = PHARMACY_ENQUIRY_CATEGORIES
    else:
        categories = sorted(set(CUSTOMER_ENQUIRY_CATEGORIES + PHARMACY_ENQUIRY_CATEGORIES))

    return {
        "categories": categories,
        "customer_categories": CUSTOMER_ENQUIRY_CATEGORIES,
        "pharmacy_categories": PHARMACY_ENQUIRY_CATEGORIES,
        "statuses": TICKET_STATUSES,
        "priorities": TICKET_PRIORITIES,
    }


@router.post("/enquiries", status_code=status.HTTP_201_CREATED)
async def create_enquiry(
    category: str = Form(...),
    subject: str = Form(...),
    description: str = Form(...),
    priority: str = Form("Medium"),
    files: list[UploadFile] = File(default=[]),
    user: UserProxy = Depends(require_roles("customer", "pharmacy_owner")),
    db=Depends(get_mongo_db),
):
    """Creates a new support enquiry for an authenticated Customer or Pharmacy Owner."""
    cat_clean = category.strip()
    subj_clean = subject.strip()
    desc_clean = description.strip()
    prio_clean = priority.strip().title() if priority else "Medium"

    if len(cat_clean) < 2 or len(cat_clean) > 100:
        raise HTTPException(400, "Please select a valid enquiry category.")
    if len(subj_clean) < 3 or len(subj_clean) > 200:
        raise HTTPException(400, "Subject must be between 3 and 200 characters.")
    if len(desc_clean) < 10 or len(desc_clean) > 4000:
        raise HTTPException(400, "Detailed description must be between 10 and 4000 characters.")
    if prio_clean not in TICKET_PRIORITIES:
        prio_clean = "Medium"

    role_lower = (user.role or "").lower()
    counter_doc = await db["counters"].find_one_and_update(
        {"_id": "support_ticket_seq"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    seq_id = int(counter_doc.get("seq", 1))
    ticket_id = f"PP-{1000 + seq_id}"
    while await db["support_tickets"].find_one({"ticket_id": ticket_id}):
        counter_doc = await db["counters"].find_one_and_update(
            {"_id": "support_ticket_seq"},
            {"$inc": {"seq": 1}},
            upsert=True,
            return_document=ReturnDocument.AFTER,
        )
        seq_id = int(counter_doc.get("seq", seq_id + 1))
        ticket_id = f"PP-{1000 + seq_id}"
    now_str = _now_str()

    attachments = await _save_attachments(ticket_id, files)

    pharmacy_id = None
    pharmacy_name = None
    pharmacy_license = None
    if role_lower == "pharmacy_owner":
        ph = await _get_owner_pharmacy(db, user.id)
        if ph:
            pharmacy_id = ph.get("id")
            pharmacy_name = ph.get("pharmacy_name") or ph.get("name")
            pharmacy_license = ph.get("license_number")

    first_msg = {
        "id": uuid.uuid4().hex[:12],
        "sender_id": user.id,
        "sender_role": role_lower,
        "sender_name": user.full_name or user.email,
        "body": desc_clean,
        "message_type": "enquiry",
        "attachments": attachments,
        "created_at": now_str,
    }

    activity = [
        {
            "action": "ticket_created",
            "actor_id": user.id,
            "actor_role": role_lower,
            "actor_name": user.full_name or user.email,
            "details": f"Enquiry {ticket_id} submitted under '{cat_clean}' (Priority: {prio_clean})",
            "created_at": now_str,
        }
    ]

    doc_id = await MongoDBManager.get_next_id("support_tickets")
    doc = {
        "id": doc_id,
        "ticket_id": ticket_id,
        "is_authenticated_ticket": True,
        "user_id": user.id,
        "user_role": role_lower,
        "submitter_name": user.full_name or user.email,
        "submitter_email": (user.email or "").lower(),
        "submitter_phone": user.phone or "",
        "pharmacy_id": pharmacy_id,
        "pharmacy_name": pharmacy_name,
        "pharmacy_license": pharmacy_license,
        "category": cat_clean,
        "subject": subj_clean,
        "description": desc_clean,
        "status": "New",
        "priority": prio_clean,
        "messages": [first_msg],
        "attachments": attachments,
        "activity_history": activity,
        "last_reply_by": role_lower,
        "last_reply_at": now_str,
        "created_at": now_str,
        "updated_at": now_str,
    }

    await db["support_tickets"].insert_one(doc)

    # Notify State Admins
    role_label = "Pharmacy Owner" if role_lower == "pharmacy_owner" else "Customer"
    await _notify_admins(
        db=db,
        title=f"New {role_label} Enquiry ({ticket_id})",
        message=f"{doc['submitter_name']} submitted a {prio_clean} priority enquiry: '{subj_clean}' [{cat_clean}].",
        category="support_ticket",
    )

    await log_action(
        db,
        user.id,
        "create_support_ticket",
        "support_tickets",
        doc_id,
        {"ticket_id": ticket_id, "category": cat_clean, "priority": prio_clean, "user_role": role_lower},
    )

    return {
        "status": "success",
        "message": f"Your enquiry has been submitted under ticket {ticket_id}.",
        "ticket": _serialize_ticket(doc, include_details=True),
    }


@router.get("/my-enquiries")
async def list_my_enquiries(
    status_filter: str | None = Query(default=None, alias="status"),
    category: str | None = None,
    search: str | None = None,
    user: UserProxy = Depends(require_roles("customer", "pharmacy_owner")),
    db=Depends(get_mongo_db),
):
    """Lists enquiries belonging strictly to the authenticated Customer or Pharmacy Owner."""
    role_lower = (user.role or "").lower()
    if role_lower == "pharmacy_owner":
        ph = await _get_owner_pharmacy(db, user.id)
        if ph and ph.get("id") is not None:
            owner_clause = {"$or": [{"user_id": user.id}, {"pharmacy_id": ph.get("id")}]}
        else:
            owner_clause = {"user_id": user.id}
    else:
        owner_clause = {"user_id": user.id}

    query: dict = {"$and": [owner_clause, {"is_authenticated_ticket": True}]}
    if status_filter and status_filter != "All":
        query["$and"].append({"status": status_filter})
    if category and category != "All":
        query["$and"].append({"category": category})
    if search and search.strip():
        pattern = re.escape(search.strip())
        query["$and"].append({
            "$or": [
                {"ticket_id": {"$regex": pattern, "$options": "i"}},
                {"subject": {"$regex": pattern, "$options": "i"}},
                {"description": {"$regex": pattern, "$options": "i"}},
            ]
        })

    cursor = db["support_tickets"].find(query).sort("updated_at", -1).limit(200)
    enquiries = []
    async for doc in cursor:
        enquiries.append(_serialize_ticket(doc, include_details=False))

    return {"enquiries": enquiries}


@router.get("/enquiries/{ticket_id}")
async def get_enquiry_detail(
    ticket_id: str,
    user: UserProxy = Depends(require_roles("customer", "pharmacy_owner", "admin", "state_admin")),
    db=Depends(get_mongo_db),
):
    """Returns full enquiry details, conversation messages, attachments, and activity history."""
    doc = await db["support_tickets"].find_one({"ticket_id": ticket_id.strip().upper(), "is_authenticated_ticket": True})
    if not doc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Support ticket not found.")
    await _check_ticket_access(db, doc, user)
    return {"ticket": _serialize_ticket(doc, include_details=True)}


@router.post("/enquiries/{ticket_id}/reply")
async def reply_to_enquiry(
    ticket_id: str,
    message: str = Form(...),
    request_more_info: str | bool = Form(False),
    files: list[UploadFile] = File(default=[]),
    user: UserProxy = Depends(require_roles("customer", "pharmacy_owner", "admin", "state_admin")),
    db=Depends(get_mongo_db),
):
    """Appends a reply (with optional attachments) to an existing ticket conversation."""
    clean_ticket_id = ticket_id.strip().upper()
    doc = await db["support_tickets"].find_one({"ticket_id": clean_ticket_id, "is_authenticated_ticket": True})
    if not doc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Support ticket not found.")
    await _check_ticket_access(db, doc, user)

    msg_clean = message.strip()
    if len(msg_clean) < 2 or len(msg_clean) > 4000:
        raise HTTPException(400, "Reply message must be between 2 and 4000 characters.")

    is_admin = _is_admin_user(user)
    is_info_request = (
        request_more_info
        if isinstance(request_more_info, bool)
        else str(request_more_info).strip().lower() in {"true", "1", "yes", "on"}
    )
    current_status = doc.get("status") or "New"
    if current_status == "Closed" and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This ticket is closed. Please submit a new enquiry if you need further assistance.",
        )

    attachments = await _save_attachments(clean_ticket_id, files)
    now_str = _now_str()
    sender_role = "state_admin" if is_admin else (user.role or "customer").lower()
    sender_name = user.full_name or ("State Admin" if is_admin else user.email)

    msg_entry = {
        "id": uuid.uuid4().hex[:12],
        "sender_id": user.id,
        "sender_role": sender_role,
        "sender_name": sender_name,
        "body": msg_clean,
        "message_type": "info_request" if (is_admin and is_info_request) else "reply",
        "attachments": attachments,
        "created_at": now_str,
    }

    new_status = current_status
    activities = [
        {
            "action": "info_requested" if (is_admin and is_info_request) else "reply_added",
            "actor_id": user.id,
            "actor_role": sender_role,
            "actor_name": sender_name,
            "details": "Admin requested additional information" if (is_admin and is_info_request) else f"Reply posted by {sender_name}",
            "created_at": now_str,
        }
    ]

    if is_admin:
        if is_info_request:
            new_status = "Waiting for User"
        elif current_status in ("New", "Closed"):
            new_status = "In Progress"
    else:
        if current_status in ("Waiting for User", "New"):
            new_status = "In Progress"

    if new_status != current_status:
        activities.append({
            "action": "status_changed",
            "actor_id": user.id,
            "actor_role": sender_role,
            "actor_name": sender_name,
            "details": f"Status changed from {current_status} to {new_status}",
            "created_at": now_str,
        })

    update_ops: dict = {
        "$push": {
            "messages": msg_entry,
            "activity_history": {"$each": activities},
        },
        "$set": {
            "status": new_status,
            "last_reply_by": sender_role,
            "last_reply_at": now_str,
            "updated_at": now_str,
        },
    }
    if attachments:
        update_ops["$push"]["attachments"] = {"$each": attachments}

    await db["support_tickets"].update_one({"ticket_id": clean_ticket_id}, update_ops)
    updated_doc = await db["support_tickets"].find_one({"ticket_id": clean_ticket_id})

    # Notifications
    if is_admin:
        target_panel = "pharmacy" if doc.get("user_role") == "pharmacy_owner" else "customer"
        target_link = "/pharmacy/support" if target_panel == "pharmacy" else "/customer/support"
        title = (
            f"Additional Info Requested ({clean_ticket_id})"
            if is_info_request
            else f"Support Reply on {clean_ticket_id}"
        )
        await create_notification(
            db=db,
            user_id=doc["user_id"],
            category="support_reply",
            title=title,
            message=f"State Admin replied to '{doc.get('subject')}': {msg_clean[:140]}",
            send_email=True,
            panel=target_panel,
            link_url=target_link,
        )
    else:
        await _notify_admins(
            db=db,
            title=f"User Reply on {clean_ticket_id}",
            message=f"{sender_name} replied to '{doc.get('subject')}': {msg_clean[:140]}",
            category="support_reply",
        )

    await log_action(
        db,
        user.id,
        "reply_support_ticket",
        "support_tickets",
        doc.get("id"),
        {"ticket_id": clean_ticket_id, "sender_role": sender_role, "new_status": new_status},
    )

    return {
        "status": "success",
        "message": "Reply sent successfully.",
        "ticket": _serialize_ticket(updated_doc, include_details=True),
    }


@router.get("/enquiries/{ticket_id}/attachments/{attachment_id}")
async def download_attachment(
    ticket_id: str,
    attachment_id: str,
    user: UserProxy = Depends(require_roles("customer", "pharmacy_owner", "admin", "state_admin")),
    db=Depends(get_mongo_db),
):
    """Securely streams a ticket attachment after verifying ticket ownership or admin access."""
    clean_ticket_id = ticket_id.strip().upper()
    doc = await db["support_tickets"].find_one({"ticket_id": clean_ticket_id, "is_authenticated_ticket": True})
    if not doc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Support ticket not found.")
    await _check_ticket_access(db, doc, user)

    target_att = None
    for att in (doc.get("attachments") or []):
        if att.get("id") == attachment_id:
            target_att = att
            break
    if not target_att:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Attachment not found.")

    root = _support_upload_root()
    file_path = (root / target_att.get("relative_path", "")).resolve()
    if root not in file_path.parents or not file_path.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Attachment file not found on server.")

    return FileResponse(
        path=str(file_path),
        media_type=target_att.get("content_type", "application/octet-stream"),
        filename=target_att.get("filename", "attachment"),
    )


# ---------------------------------------------------------------------------
# State Admin Centralized Enquiry & Support Management
# ---------------------------------------------------------------------------

@router.get("/admin/enquiries")
async def admin_list_enquiries(
    user_role: str | None = None,
    category: str | None = None,
    priority: str | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    date_from: str | None = None,
    date_to: str | None = None,
    search: str | None = None,
    admin: UserProxy = Depends(require_roles("admin", "state_admin")),
    db=Depends(get_mongo_db),
):
    """Centralized State Admin inbox across Customer and Pharmacy Owner enquiries."""
    base_filter = {"is_authenticated_ticket": True}

    # Summary counts across all authenticated tickets
    total = await db["support_tickets"].count_documents(base_filter)
    new_count = await db["support_tickets"].count_documents({**base_filter, "status": "New"})
    in_progress_count = await db["support_tickets"].count_documents({**base_filter, "status": "In Progress"})
    waiting_count = await db["support_tickets"].count_documents({**base_filter, "status": "Waiting for User"})
    resolved_count = await db["support_tickets"].count_documents({**base_filter, "status": "Resolved"})
    closed_count = await db["support_tickets"].count_documents({**base_filter, "status": "Closed"})

    clauses: list[dict] = [base_filter]
    if user_role and user_role != "All":
        clauses.append({"user_role": user_role})
    if category and category != "All":
        clauses.append({"category": category})
    if priority and priority != "All":
        clauses.append({"priority": priority})
    if status_filter and status_filter != "All":
        clauses.append({"status": status_filter})
    if date_from and date_from.strip():
        clauses.append({"created_at": {"$gte": date_from.strip()}})
    if date_to and date_to.strip():
        clauses.append({"created_at": {"$lte": f"{date_to.strip()} 23:59:59.999999"}})
    if search and search.strip():
        pat = re.escape(search.strip())
        clauses.append({
            "$or": [
                {"ticket_id": {"$regex": pat, "$options": "i"}},
                {"subject": {"$regex": pat, "$options": "i"}},
                {"submitter_name": {"$regex": pat, "$options": "i"}},
                {"submitter_email": {"$regex": pat, "$options": "i"}},
                {"pharmacy_name": {"$regex": pat, "$options": "i"}},
            ]
        })

    query = {"$and": clauses} if len(clauses) > 1 else base_filter
    cursor = db["support_tickets"].find(query).sort("updated_at", -1).limit(300)
    enquiries = []
    async for doc in cursor:
        enquiries.append(_serialize_ticket(doc, include_details=False))

    return {
        "summary": {
            "total": total,
            "new": new_count,
            "in_progress": in_progress_count,
            "waiting_for_user": waiting_count,
            "resolved": resolved_count,
            "closed": closed_count,
        },
        "enquiries": enquiries,
    }


class AdminTicketUpdate(BaseModel):
    status: str | None = None
    priority: str | None = None
    note: str | None = Field(default=None, max_length=500)


@router.patch("/admin/enquiries/{ticket_id}")
async def admin_update_enquiry(
    ticket_id: str,
    payload: AdminTicketUpdate,
    admin: UserProxy = Depends(require_roles("admin", "state_admin")),
    db=Depends(get_mongo_db),
):
    """Allows State Admin to update ticket status, priority, close or reopen tickets."""
    clean_ticket_id = ticket_id.strip().upper()
    doc = await db["support_tickets"].find_one({"ticket_id": clean_ticket_id, "is_authenticated_ticket": True})
    if not doc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Support ticket not found.")

    now_str = _now_str()
    actor_name = admin.full_name or admin.email or "State Admin"
    updates: dict = {"updated_at": now_str}
    activities: list[dict] = []

    old_status = doc.get("status") or "New"
    old_priority = doc.get("priority") or "Medium"

    if payload.status is not None:
        if payload.status not in TICKET_STATUSES:
            raise HTTPException(400, f"Invalid status. Allowed: {', '.join(TICKET_STATUSES)}")
        if payload.status != old_status:
            updates["status"] = payload.status
            action_name = (
                "ticket_closed" if payload.status == "Closed"
                else "ticket_reopened" if old_status == "Closed"
                else "status_changed"
            )
            detail_msg = f"Status changed from {old_status} to {payload.status}"
            if payload.note and payload.note.strip():
                detail_msg += f" ({payload.note.strip()})"
            activities.append({
                "action": action_name,
                "actor_id": admin.id,
                "actor_role": "state_admin",
                "actor_name": actor_name,
                "details": detail_msg,
                "created_at": now_str,
            })

    if payload.priority is not None:
        if payload.priority not in TICKET_PRIORITIES:
            raise HTTPException(400, f"Invalid priority. Allowed: {', '.join(TICKET_PRIORITIES)}")
        if payload.priority != old_priority:
            updates["priority"] = payload.priority
            activities.append({
                "action": "priority_changed",
                "actor_id": admin.id,
                "actor_role": "state_admin",
                "actor_name": actor_name,
                "details": f"Priority changed from {old_priority} to {payload.priority}",
                "created_at": now_str,
            })

    if not activities:
        return {
            "status": "success",
            "message": "No changes applied.",
            "ticket": _serialize_ticket(doc, include_details=True),
        }

    await db["support_tickets"].update_one(
        {"ticket_id": clean_ticket_id},
        {
            "$set": updates,
            "$push": {"activity_history": {"$each": activities}},
        },
    )
    updated_doc = await db["support_tickets"].find_one({"ticket_id": clean_ticket_id})

    # Notify submitter if status changed
    if "status" in updates and doc.get("user_id") is not None:
        target_panel = "pharmacy" if doc.get("user_role") == "pharmacy_owner" else "customer"
        target_link = "/pharmacy/support" if target_panel == "pharmacy" else "/customer/support"
        await create_notification(
            db=db,
            user_id=doc["user_id"],
            category="support_status",
            title=f"Ticket {clean_ticket_id} Status: {updates['status']}",
            message=f"Your enquiry '{doc.get('subject')}' status was updated from {old_status} to {updates['status']}.",
            send_email=True,
            panel=target_panel,
            link_url=target_link,
        )

    await log_action(
        db,
        admin.id,
        "update_support_ticket",
        "support_tickets",
        doc.get("id"),
        {"ticket_id": clean_ticket_id, "updates": {k: v for k, v in updates.items() if k != "updated_at"}},
    )

    return {
        "status": "success",
        "message": f"Ticket {clean_ticket_id} updated.",
        "ticket": _serialize_ticket(updated_doc, include_details=True),
    }
