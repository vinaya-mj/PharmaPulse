import base64
import hashlib
import os
import re
import uuid
from datetime import datetime, timezone
from typing import Any, Tuple

from bson import ObjectId
from gridfs import AsyncGridFSBucket

from app.core.deps import resolve_doc_path
from app.db.mongodb import SQLiteFallbackDB

ALLOWED_DOC_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_DOC_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

MEDIA_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}


def get_media_type(filename: str | None, fallback: str = "application/octet-stream") -> str:
    if not filename:
        return fallback
    ext = os.path.splitext(filename)[1].lower()
    return MEDIA_TYPES.get(ext, fallback)


def sanitize_filename(filename: str | None, default_name: str = "license_document.pdf") -> str:
    if not filename:
        return default_name
    base = os.path.basename(filename.strip())
    cleaned = re.sub(r'[^\w.\- ]+', "_", base).strip()
    return cleaned or default_name


def has_persistent_or_local_doc(pharmacy: dict | None) -> bool:
    if not pharmacy:
        return False
    if pharmacy.get("license_doc_gridfs_id") or pharmacy.get("license_doc_file_id"):
        return True
    resolved = resolve_doc_path(pharmacy.get("license_doc_path"))
    return bool(resolved and os.path.exists(resolved))


async def save_license_document(
    db: Any,
    file_bytes: bytes,
    filename: str,
    content_type: str | None = None,
    pharmacy_id: int | None = None,
    drug_license_no: str | None = None,
) -> dict:
    """Persist a pharmacy drug licence document durably in MongoDB GridFS (or SQLite fallback)."""
    safe_name = sanitize_filename(filename)
    mime = content_type or get_media_type(safe_name)
    size_bytes = len(file_bytes)
    sha256 = hashlib.sha256(file_bytes).hexdigest()
    doc_id = f"dl_{uuid.uuid4().hex}"
    now_iso = datetime.now(timezone.utc).isoformat()

    if isinstance(db, SQLiteFallbackDB):
        await db["license_documents"].insert_one({
            "doc_id": doc_id,
            "pharmacy_id": pharmacy_id,
            "drug_license_no": drug_license_no,
            "filename": safe_name,
            "content_type": mime,
            "size_bytes": size_bytes,
            "sha256": sha256,
            "data_b64": base64.b64encode(file_bytes).decode("ascii"),
            "uploaded_at": now_iso,
        })
        return {
            "license_doc_file_id": doc_id,
            "license_doc_gridfs_id": None,
            "license_doc_storage": "sqlite",
            "license_doc_name": safe_name,
            "license_doc_content_type": mime,
            "license_doc_size": size_bytes,
            "license_doc_sha256": sha256,
            "license_doc_uploaded_at": now_iso,
        }

    bucket = AsyncGridFSBucket(db, bucket_name="license_documents")
    metadata = {
        "doc_id": doc_id,
        "pharmacy_id": pharmacy_id,
        "drug_license_no": drug_license_no,
        "content_type": mime,
        "size_bytes": size_bytes,
        "sha256": sha256,
        "uploaded_at": now_iso,
    }
    grid_id = await bucket.upload_from_stream(safe_name, file_bytes, metadata=metadata)
    return {
        "license_doc_file_id": doc_id,
        "license_doc_gridfs_id": str(grid_id),
        "license_doc_storage": "gridfs",
        "license_doc_name": safe_name,
        "license_doc_content_type": mime,
        "license_doc_size": size_bytes,
        "license_doc_sha256": sha256,
        "license_doc_uploaded_at": now_iso,
    }


async def read_license_document(db: Any, pharmacy: dict) -> Tuple[bytes, str, str] | None:
    """Retrieve (file_bytes, filename, media_type) from GridFS, SQLite fallback, or local disk."""
    filename = sanitize_filename(
        pharmacy.get("license_doc_name")
        or (os.path.basename(pharmacy["license_doc_path"]) if pharmacy.get("license_doc_path") else None),
        default_name=f"licence-{pharmacy.get('id', 'doc')}.pdf",
    )
    media_type = pharmacy.get("license_doc_content_type") or get_media_type(filename)

    # 1. MongoDB Atlas GridFS
    gridfs_id = pharmacy.get("license_doc_gridfs_id")
    if gridfs_id and not isinstance(db, SQLiteFallbackDB):
        try:
            bucket = AsyncGridFSBucket(db, bucket_name="license_documents")
            stream = await bucket.open_download_stream(ObjectId(gridfs_id))
            data = await stream.read()
            if data:
                return data, filename, media_type
        except Exception:
            pass

    # 2. SQLite fallback / license_documents collection
    file_id = pharmacy.get("license_doc_file_id")
    if file_id:
        try:
            doc = await db["license_documents"].find_one({"doc_id": file_id})
            if doc and doc.get("data_b64"):
                data = base64.b64decode(doc["data_b64"])
                return data, doc.get("filename") or filename, doc.get("content_type") or media_type
        except Exception:
            pass

    # 3. Local disk fallback + automatic non-destructive promotion to GridFS
    resolved_path = resolve_doc_path(pharmacy.get("license_doc_path"))
    if resolved_path and os.path.exists(resolved_path):
        with open(resolved_path, "rb") as f:
            data = f.read()
        if data:
            if not isinstance(db, SQLiteFallbackDB) and not gridfs_id and pharmacy.get("id") is not None:
                try:
                    meta = await save_license_document(
                        db=db,
                        file_bytes=data,
                        filename=filename,
                        content_type=media_type,
                        pharmacy_id=pharmacy.get("id"),
                        drug_license_no=pharmacy.get("drug_license_no"),
                    )
                    await db["pharmacies"].update_one({"id": pharmacy["id"]}, {"$set": meta})
                except Exception:
                    pass
            return data, filename, media_type

    return None


async def migrate_local_documents_to_gridfs(db: Any) -> dict:
    """Safely migrate any surviving local-disk licence files into MongoDB GridFS."""
    migrated = 0
    already_persistent = 0
    missing_on_disk = 0
    missing_pharmacy_ids: list[int] = []

    cursor = db["pharmacies"].find({})
    async for p in cursor:
        if p.get("license_doc_gridfs_id") or p.get("license_doc_file_id"):
            already_persistent += 1
            continue
        resolved = resolve_doc_path(p.get("license_doc_path"))
        if resolved and os.path.exists(resolved):
            with open(resolved, "rb") as f:
                data = f.read()
            if data:
                fname = sanitize_filename(p.get("license_doc_name") or os.path.basename(resolved))
                meta = await save_license_document(
                    db=db,
                    file_bytes=data,
                    filename=fname,
                    content_type=get_media_type(fname),
                    pharmacy_id=p.get("id"),
                    drug_license_no=p.get("drug_license_no"),
                )
                await db["pharmacies"].update_one({"id": p["id"]}, {"$set": meta})
                migrated += 1
                continue
        if p.get("license_doc_path") or p.get("license_doc_name"):
            missing_on_disk += 1
            if p.get("id") is not None:
                missing_pharmacy_ids.append(p["id"])

    return {
        "migrated": migrated,
        "already_persistent": already_persistent,
        "missing_on_disk": missing_on_disk,
        "missing_pharmacy_ids": missing_pharmacy_ids,
    }
