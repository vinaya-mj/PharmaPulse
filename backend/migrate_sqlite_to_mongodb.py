import os
import sqlite3
import datetime
from pathlib import Path
from dotenv import load_dotenv
from pymongo import MongoClient, UpdateOne

# Load environment
env_path = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=env_path)

MONGODB_URI = os.getenv("MONGODB_URI")
DB_NAME = os.getenv("MONGODB_DB_NAME", "PharmaPulse")
SQLITE_DB = Path(__file__).resolve().parent / "medicine.db"

if not MONGODB_URI:
    raise ValueError("MONGODB_URI not found in backend/.env")

if not SQLITE_DB.exists():
    raise FileNotFoundError(f"SQLite database not found at {SQLITE_DB}")

def convert_val(val):
    if val is None:
        return None
    if isinstance(val, (int, float, str, bool, bytes)):
        return val
    return str(val)

def run_migration():
    print(f"Connecting to MongoDB Atlas (DB: {DB_NAME})...")
    client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=10000)
    # verify connection
    client.admin.command('ping')
    db = client[DB_NAME]
    print("MongoDB Atlas connection established successfully.")

    print(f"Opening SQLite database: {SQLITE_DB} (Read-only)...")
    conn = sqlite3.connect(f"file:{SQLITE_DB.as_posix()}?mode=ro", uri=True)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    # Get all tables
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';")
    tables = [row["name"] for row in cursor.fetchall()]
    print(f"Found {len(tables)} tables to migrate.")

    report = []
    total_sqlite = 0
    total_mongo = 0
    total_failed = 0

    for table in sorted(tables):
        cursor.execute(f"PRAGMA table_info({table});")
        columns = [col["name"] for col in cursor.fetchall()]

        cursor.execute(f"SELECT * FROM {table};")
        rows = cursor.fetchall()
        sqlite_count = len(rows)
        total_sqlite += sqlite_count

        collection = db[table]
        # ensure index on 'id' if 'id' in columns
        if "id" in columns:
            collection.create_index("id", unique=True)

        operations = []
        for row in rows:
            doc = {col: convert_val(row[col]) for col in columns}
            # Use 'id' for deduplication / idempotent upsert
            if "id" in doc and doc["id"] is not None:
                operations.append(
                    UpdateOne({"id": doc["id"]}, {"$set": doc}, upsert=True)
                )
            else:
                # If no id column, match on all fields
                operations.append(
                    UpdateOne(doc, {"$set": doc}, upsert=True)
                )

        if operations:
            try:
                res = collection.bulk_write(operations, ordered=False)
            except Exception as e:
                print(f"Error migrating table {table}: {e}")
                total_failed += 1

        mongo_count = collection.count_documents({})
        total_mongo += mongo_count

        match_status = "MATCH" if sqlite_count == mongo_count else "MISMATCH"
        report.append({
            "table": table,
            "sqlite_count": sqlite_count,
            "mongo_count": mongo_count,
            "status": match_status
        })

    conn.close()
    client.close()

    print("\n" + "="*60)
    print("MIGRATION VERIFICATION REPORT")
    print("="*60)
    print(f"{'Table / Collection':<30} | {'SQLite':<8} | {'MongoDB':<8} | {'Status'}")
    print("-" * 60)
    for r in report:
        print(f"{r['table']:<30} | {r['sqlite_count']:<8} | {r['mongo_count']:<8} | {r['status']}")
    print("-" * 60)
    print(f"{'TOTAL RECORDS':<30} | {total_sqlite:<8} | {total_mongo:<8} | {'SUCCESS' if total_sqlite == total_mongo else 'CHECK'}")
    print("="*60)

if __name__ == "__main__":
    run_migration()
