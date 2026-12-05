import sqlite3

def run_migration():
    conn = sqlite3.connect('backend/medicine.db')
    cursor = conn.cursor()
    existing_cols = [c[1] for c in cursor.execute('PRAGMA table_info(pharmacies)').fetchall()]

    columns_to_add = [
        ('state', 'TEXT'),
        ('district', 'TEXT'),
        ('pincode', 'TEXT'),
        ('pharmacy_reg_no', 'TEXT'),
        ('issuing_authority', 'TEXT'),
        ('pharmacy_type', 'TEXT'),
        ('license_valid_until', 'DATE'),
        ('license_doc_path', 'TEXT'),
        ('license_doc_name', 'TEXT'),
        ('admin_notes', 'TEXT'),
        ('verified_at', 'DATETIME'),
        ('verified_by_id', 'INTEGER'),
        ('verification_history', 'TEXT')
    ]

    for col_name, col_type in columns_to_add:
        if col_name not in existing_cols:
            cursor.execute(f"ALTER TABLE pharmacies ADD COLUMN {col_name} {col_type}")
            print(f"Added column {col_name}")

    conn.commit()
    conn.close()
    print("Migration finished successfully!")

if __name__ == '__main__':
    run_migration()

