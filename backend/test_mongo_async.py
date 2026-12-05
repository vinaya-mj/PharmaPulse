import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))

import asyncio
from app.db.mongodb import MongoDBManager, get_mongo_db

async def test():
    db = await get_mongo_db()
    users_count = await db["users"].count_documents({})
    next_id = await MongoDBManager.get_next_id("users")
    print(f"Connected to MongoDB Atlas! Total users: {users_count}, Next User ID: {next_id}")
    await MongoDBManager.close()

if __name__ == "__main__":
    asyncio.run(test())
