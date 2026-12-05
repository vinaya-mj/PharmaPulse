import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from app.db.mongodb import MongoDBManager, get_mongo_db
from app.routers.auth import login
from app.schemas.auth import LoginRequest
from app.core.security import decode_token

async def test_auth_flows():
    db = await get_mongo_db()

    # 1. Test Login with an existing user in MongoDB (Admin user ID 1)
    admin_user = await db["users"].find_one({"role": "admin"})
    print("Found admin user in MongoDB:", admin_user.get("email") if admin_user else None)

    # 2. Test Customer Login with user 14 (synced from SQLite)
    user_14 = await db["users"].find_one({"id": 14})
    print("User 14 in MongoDB Atlas:", user_14.get("email") if user_14 else None)

    # 3. Test token creation & decoding
    from app.core.security import create_access_token
    token = create_access_token(14, "customer")
    payload = decode_token(token)
    print("Token decoded successfully:", payload)
    assert int(payload["sub"]) == 14
    assert payload["role"] == "customer"
    print("JWT Token validation passed!")

    await MongoDBManager.close()

if __name__ == "__main__":
    asyncio.run(test_auth_flows())
