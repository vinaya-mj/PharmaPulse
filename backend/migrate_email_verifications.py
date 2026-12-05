import sqlite3
import os

dbs = ["backend/medicine.db", "backend/test_medicine.db"]

create_table_sql = """
CREATE TABLE IF NOT EXISTS email_verifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(255) NOT NULL,
    otp_hash VARCHAR(255) NOT NULL,
    purpose VARCHAR(50) DEFAULT 'registration',
    verification_token VARCHAR(255),
    attempts INTEGER DEFAULT 0,
    is_verified BOOLEAN DEFAULT 0,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_email_verifications_email ON email_verifications (email);
CREATE INDEX IF NOT EXISTS ix_email_verifications_token ON email_verifications (verification_token);
"""

for db_path in dbs:
    if os.path.exists(db_path):
        conn = sqlite3.connect(db_path)
        cur = conn.cursor()
        cur.executescript(create_table_sql)
        conn.commit()
        conn.close()
        print(f"Created email_verifications in {db_path}")

print("Migration completed successfully!")

