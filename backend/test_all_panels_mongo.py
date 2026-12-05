import asyncio
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from app.db.mongodb import MongoDBManager, get_mongo_db
from app.core.deps import UserProxy
from app.routers.search import search_medicines
from app.routers.inventory import list_batches
from app.routers.ml_router import get_shortage_predictions
from app.routers.notifications import list_notifications

async def run_panel_tests():
    db = await get_mongo_db()
    print("Testing MongoDB Atlas connectivity for panels...")

    # 1. Test Customer Search against MongoDB Atlas
    admin_user = await db["users"].find_one({"role": "admin"})
    admin_proxy = UserProxy(admin_user)
    search_res = await search_medicines(q="Paracetamol", db=db, _=admin_proxy)
    print(f"Customer Search Test: Found {len(search_res['results'])} medicine results in MongoDB Atlas.")

    # 2. Test Pharmacy Inventory listing from MongoDB Atlas
    ph = await db["pharmacies"].find_one({"status": {"$in": ["verified", "approved"]}})
    if ph:
        batches_res = await list_batches(db=db, ph=ph)
        print(f"Pharmacy Inventory Test: Found {batches_res['total']} active batches in MongoDB Atlas.")

    # 3. Test AI Shortage Predictions from MongoDB Atlas
    shortage_res = await get_shortage_predictions(db=db, user=admin_proxy)
    print(f"AI Prediction Test: Evaluated {len(shortage_res['items'])} shortage risks. Summary: {shortage_res['summary']}")

    # 4. Test Notifications from MongoDB Atlas
    notifs = await list_notifications(panel="customer", db=db, user=admin_proxy)
    print(f"Notifications Test: Successfully loaded {len(notifs)} panel notifications from MongoDB Atlas.")

    await MongoDBManager.close()
    print("All panel checks completed successfully!")

if __name__ == "__main__":
    asyncio.run(run_panel_tests())
