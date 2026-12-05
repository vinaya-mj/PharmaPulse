import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from app.db.mongodb import MongoDBManager, get_mongo_db
from app.core.security import hash_password, verify_password
from app.routers.auth import _validate_strong_password, register_customer
from app.schemas.auth import CustomerRegister

async def run_test():
    db = await get_mongo_db()
    test_email = "direct_mongo_test_user@example.com"

    # Clean up test email if previously created
    await db["users"].delete_many({"email": test_email})
    await db["email_verifications"].delete_many({"email": test_email})

    # 1. Create verified OTP session
    token = "test_verified_token_12345"
    await db["email_verifications"].insert_one({
        "id": await MongoDBManager.get_next_id("email_verifications"),
        "email": test_email,
        "purpose": "registration",
        "verification_token": token,
        "is_verified": True,
        "attempts": 1,
        "created_at": "2026-11-18 10:00:00",
        "expires_at": "2026-11-18 12:00:00",
    })

    # 2. Register customer via MongoDB registration logic
    reg_data = CustomerRegister(
        full_name="Direct Mongo Tester",
        email=test_email,
        phone="9876543219",
        password="TestPassword@123",
        verification_token=token
    )

    res = await register_customer(reg_data, db=db)
    print("Registration response:", res)

    # 3. Check MongoDB directly
    mongo_user = await db["users"].find_one({"email": test_email})
    print("Found user in MongoDB Atlas:", mongo_user is not None)
    if mongo_user:
        print(f"MongoDB User ID: {mongo_user.get('id')}, Name: {mongo_user.get('full_name')}, Role: {mongo_user.get('role')}")
        assert verify_password("TestPassword@123", mongo_user["password_hash"])
        print("Password verification passed!")

    # 4. Clean up test user
    await db["users"].delete_many({"email": test_email})
    print("Cleaned up test record.")
    await MongoDBManager.close()

if __name__ == "__main__":
    asyncio.run(run_test())
