from datetime import datetime, timezone
from app.db.mongodb import MongoDBManager, get_mongo_db


SENSITIVE_KEYS = {"password", "password_hash", "otp", "otp_hash", "token", "access_token", "verification_token", "secret"}


def _sanitize_details(details: dict | None) -> dict | None:
    if not isinstance(details, dict):
        return details
    return {
        k: ("[REDACTED]" if str(k).lower() in SENSITIVE_KEYS else v)
        for k, v in details.items()
    }


async def log_action(db, user_id, action: str, entity: str | None = None,
                     entity_id: int | None = None, details: dict | None = None) -> None:
    """Add an audit entry to MongoDB Atlas. Never pass passwords/tokens in `details`."""
    try:
        next_id = await MongoDBManager.get_next_id("audit_logs")
        doc = {
            "id": next_id,
            "user_id": user_id,
            "action": action,
            "entity": entity,
            "entity_id": entity_id,
            "details": _sanitize_details(details),
            "created_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
        }
        await db["audit_logs"].insert_one(doc)
    except Exception as e:
        # Audit logs should not break business flow if logging fails
        print(f"Warning: Audit log error: {e}")
