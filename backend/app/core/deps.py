import json
import os
from pathlib import Path
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.core.config import settings
from app.core.security import decode_token
from app.db.mongodb import get_mongo_db

bearer = HTTPBearer(auto_error=False)


def resolve_doc_path(path: str | None) -> str | None:
    """Robustly resolve stored document path across various execution environments."""
    if not path:
        return None
    # 1. As-is check
    if os.path.exists(path):
        return os.path.abspath(path)
    # 2. Check in licenses_upload_dir by basename
    base = os.path.basename(path)
    candidate = settings.licenses_upload_dir / base
    if candidate.exists():
        return str(candidate.resolve())
    # 3. Relative to effective_upload_dir
    candidate = settings.effective_upload_dir / path
    if candidate.exists():
        return str(candidate.resolve())
    # 4. Search in cwd or parent
    for check_root in (Path.cwd(), Path.cwd() / "backend", settings.effective_upload_dir.parent):
        candidate = check_root / path
        if candidate.exists():
            return str(candidate.resolve())
    return None


def normalize_history(raw) -> list:
    """Safely normalize verification_history from list, dict, JSON string, or None into a list."""
    if raw is None:
        return []
    if isinstance(raw, list):
        return list(raw)
    if isinstance(raw, dict):
        return [raw]
    if isinstance(raw, str):
        s = raw.strip()
        if not s:
            return []
        try:
            parsed = json.loads(s)
            if isinstance(parsed, list):
                return parsed
            if isinstance(parsed, dict):
                return [parsed]
        except Exception:
            return []
    return []


class UserProxy:
    """Provides attribute-style access for user dictionaries to ensure full backwards compatibility."""
    def __init__(self, data: dict):
        self._data = data

    def __getattr__(self, name: str):
        if name in self._data:
            return self._data[name]
        return None

    def __getitem__(self, item: str):
        return self._data[item]

    def get(self, key, default=None):
        return self._data.get(key, default)

    @property
    def id(self) -> int:
        return self._data.get("id")

    @property
    def email(self) -> str:
        return self._data.get("email")

    @property
    def role(self) -> str:
        return self._data.get("role")

    @property
    def is_active(self) -> bool:
        return bool(self._data.get("is_active", True))

    @property
    def full_name(self) -> str:
        return self._data.get("full_name")

    @property
    def phone(self) -> str:
        return self._data.get("phone")

    def to_dict(self) -> dict:
        d = dict(self._data)
        if "_id" in d:
            d["_id"] = str(d["_id"])
        return d


async def get_current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer),
                           db = Depends(get_mongo_db)) -> UserProxy:
    unauthorized = HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or missing credentials")
    if creds is None:
        raise unauthorized
    try:
        payload = decode_token(creds.credentials)
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise unauthorized

    user_doc = await db["users"].find_one({"id": user_id})
    if user_doc is None:
        # Fallback check SQLite medicine.db if MongoDB is running as primary
        try:
            from app.db.session import SessionLocal
            from app.models.models import User as SqliteUser
            s = SessionLocal()
            try:
                row = s.query(SqliteUser).filter(SqliteUser.id == user_id).first()
                if row:
                    user_doc = {
                        "id": row.id,
                        "full_name": row.full_name,
                        "email": row.email,
                        "phone": row.phone,
                        "password_hash": row.password_hash,
                        "role": row.role,
                        "is_active": row.is_active,
                        "created_at": row.created_at.strftime("%Y-%m-%d %H:%M:%S.%f") if row.created_at else None,
                    }
            finally:
                s.close()
        except Exception:
            pass

    if user_doc is None or not user_doc.get("is_active", True):
        raise unauthorized
    return UserProxy(user_doc)


async def get_optional_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer),
                            db = Depends(get_mongo_db)) -> UserProxy | None:
    if creds is None:
        return None
    try:
        payload = decode_token(creds.credentials)
        user_id = int(payload["sub"])
        user_doc = await db["users"].find_one({"id": user_id})
        if user_doc and user_doc.get("is_active", True):
            return UserProxy(user_doc)
    except Exception:
        pass
    return None


ADMIN_ROLES = {"admin", "state_admin", "STATE_ADMIN"}


def require_roles(*roles: str):
    allowed = set()
    for r in roles:
        allowed.add(r.lower())
        if r.lower() in ("admin", "state_admin"):
            allowed.update({"admin", "state_admin", "state_admin".upper()})

    async def checker(user: UserProxy = Depends(get_current_user)) -> UserProxy:
        user_role = user.role.lower() if user.role else ""
        if user_role not in allowed and user.role not in roles:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "You do not have permission for this action")
        return user
    return checker


async def get_my_pharmacy(user: UserProxy = Depends(require_roles("pharmacy_owner")),
                          db = Depends(get_mongo_db)):
    """The logged-in owner's pharmacy fetched from MongoDB Atlas."""
    # The database column/field in pharmacies is owner_id, with fallback to user_id
    pharmacy = await db["pharmacies"].find_one({
        "$or": [
            {"owner_id": user.id},
            {"user_id": user.id}
        ]
    })
    if not pharmacy or pharmacy.get("status") not in ("approved", "verified"):
        status_name = pharmacy.get("status") if pharmacy else "unregistered"
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            f"Your pharmacy account status is '{status_name}'. Access restricted until approved by state admin."
        )
    return UserProxy(pharmacy)
