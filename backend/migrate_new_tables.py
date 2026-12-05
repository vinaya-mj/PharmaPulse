import sqlite3
import os
import sys

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.db.base import Base
from app.db.session import engine
import app.models

print("[MIGRATION] Creating any missing tables from Base.metadata...")
Base.metadata.create_all(bind=engine)

# Also ensure SQLite columns on existing tables are present in all database locations
candidate_files = [
    os.path.join(backend_dir, "medicine.db"),
    os.path.join(os.path.dirname(backend_dir), "medicine.db"),
    os.path.join(backend_dir, "test_medicine.db"),
]

for db_file in candidate_files:
    if os.path.exists(db_file):
        print(f"[MIGRATION] Checking columns in {db_file}...")
        conn = sqlite3.connect(db_file)
        cur = conn.cursor()

        # MedicineBatch columns
        cur.execute("PRAGMA table_info(medicine_batches);")
        batch_cols = [c[1] for c in cur.fetchall()]
        if "is_recalled" not in batch_cols:
            print(f"Adding is_recalled to medicine_batches in {db_file}...")
            cur.execute("ALTER TABLE medicine_batches ADD COLUMN is_recalled BOOLEAN DEFAULT 0;")
        if "recall_reason" not in batch_cols:
            print(f"Adding recall_reason to medicine_batches in {db_file}...")
            cur.execute("ALTER TABLE medicine_batches ADD COLUMN recall_reason VARCHAR(300);")

        # CustomerRequest columns
        cur.execute("PRAGMA table_info(customer_requests);")
        req_cols = [c[1] for c in cur.fetchall()]
        if "reservation_code" not in req_cols:
            print(f"Adding reservation_code to customer_requests in {db_file}...")
            cur.execute("ALTER TABLE customer_requests ADD COLUMN reservation_code VARCHAR(40);")
        if "qr_data" not in req_cols:
            print(f"Adding qr_data to customer_requests in {db_file}...")
            cur.execute("ALTER TABLE customer_requests ADD COLUMN qr_data TEXT;")
        if "unit_price" not in req_cols:
            print(f"Adding unit_price to customer_requests in {db_file}...")
            cur.execute("ALTER TABLE customer_requests ADD COLUMN unit_price FLOAT;")
        if "total_price" not in req_cols:
            print(f"Adding total_price to customer_requests in {db_file}...")
            cur.execute("ALTER TABLE customer_requests ADD COLUMN total_price FLOAT;")
        if "expires_at" not in req_cols:
            print(f"Adding expires_at to customer_requests in {db_file}...")
            cur.execute("ALTER TABLE customer_requests ADD COLUMN expires_at TIMESTAMP;")
        if "collected_at" not in req_cols:
            print(f"Adding collected_at to customer_requests in {db_file}...")
            cur.execute("ALTER TABLE customer_requests ADD COLUMN collected_at TIMESTAMP;")

        # Notification columns
        cur.execute("PRAGMA table_info(notifications);")
        notif_cols = [c[1] for c in cur.fetchall()]
        if "panel" not in notif_cols:
            print(f"Adding panel to notifications in {db_file}...")
            cur.execute("ALTER TABLE notifications ADD COLUMN panel VARCHAR(30);")
        if "link_url" not in notif_cols:
            print(f"Adding link_url to notifications in {db_file}...")
            cur.execute("ALTER TABLE notifications ADD COLUMN link_url VARCHAR(200);")

        conn.commit()
        conn.close()
    print("[MIGRATION] All database columns and tables verified successfully!")
