import sys
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

print("Starting PharmaPulse Security & Verification Test Suite...")

# 1. Test Customer Login
r_cust = client.post('/api/auth/login', json={'email': 'rahul@gmail.com', 'password': 'Customer123'})
print('1. Customer Login Status:', r_cust.status_code, r_cust.json().get('role'))
assert r_cust.status_code == 200
assert r_cust.json().get('role') == 'customer'

# 2. Test Admin Login
r_admin = client.post('/api/auth/login', json={'email': 'admin@example.com', 'password': 'ChangeMe123'})
print('2. Admin Login Status:', r_admin.status_code, r_admin.json().get('role'))
assert r_admin.status_code == 200
assert r_admin.json().get('role') == 'admin'
admin_token = r_admin.json().get('access_token')
admin_headers = {'Authorization': f'Bearer {admin_token}'}

# 3. Test Approved Pharmacy Login
r_apollo = client.post('/api/auth/login', json={'email': 'apollo@pharma.com', 'password': 'Pharma123'})
print('3. Approved Pharmacy Login Status:', r_apollo.status_code, r_apollo.json().get('role'))
assert r_apollo.status_code == 200

# 4. Test New Pharmacy Registration with Document Upload
files = {'license_document': ('test_license.pdf', b'%PDF-1.4 test document content', 'application/pdf')}
form_data = {
    'pharmacy_name': 'Test Safe Pharmacy',
    'owner_name': 'Dr. Suresh Kumar',
    'contact_phone': '9876543210',
    'email': 'suresh_unique_test@pharma.com',
    'password': 'SafePassword123',
    'address': '123 MG Road, Suite 4',
    'city': 'Bengaluru',
    'state': 'Karnataka',
    'district': 'Bengaluru Urban',
    'pincode': '560001',
    'drug_license_no': 'KA-BEN-2026-TEST1',
    'pharmacy_reg_no': 'PH-KA-999',
    'issuing_authority': 'Karnataka Drugs Control Dept',
    'pharmacy_type': 'Retail Pharmacy',
    'license_valid_until': '2028-12-31'
}
r_reg = client.post('/api/auth/register/pharmacy', data=form_data, files=files)
print('4. Pharmacy Registration Status:', r_reg.status_code)
assert r_reg.status_code == 201
new_pharm_id = r_reg.json().get('pharmacy', {}).get('id')

# 5. Test Blocked Login for Pending Pharmacy
r_pending_login = client.post('/api/auth/login', json={'email': 'suresh_unique_test@pharma.com', 'password': 'SafePassword123'})
print('5. Pending Pharmacy Login Status (Expect 403):', r_pending_login.status_code)
assert r_pending_login.status_code == 403
assert r_pending_login.json()['detail']['code'] == 'PHARMACY_NOT_APPROVED'

# 6. Test Public Status Check
r_status = client.get('/api/auth/pharmacy-status?email=suresh_unique_test@pharma.com')
print('6. Public Status Check:', r_status.status_code, r_status.json().get('status'))
assert r_status.status_code == 200
assert r_status.json().get('status') == 'pending_verification'

# 7. Test Admin Document Download
r_doc = client.get(f'/api/admin/pharmacies/{new_pharm_id}/license-document', headers=admin_headers)
print('7. Admin Document Download Status:', r_doc.status_code, len(r_doc.content), 'bytes')
assert r_doc.status_code == 200
assert r_doc.content == b'%PDF-1.4 test document content'

# 8. Test Admin Verification Actions
r_review = client.post(f'/api/admin/pharmacies/{new_pharm_id}/verify', json={'status': 'under_review', 'admin_notes': 'Document verified with state registry'}, headers=admin_headers)
print('8. Mark Under Review:', r_review.status_code, r_review.json().get('status'))
assert r_review.status_code == 200
assert r_review.json().get('status') == 'under_review'

# 9. Test Admin Approval
r_approve = client.post(f'/api/admin/pharmacies/{new_pharm_id}/verify', json={'status': 'approved', 'admin_notes': 'License verified successfully'}, headers=admin_headers)
print('9. Approve Pharmacy:', r_approve.status_code, r_approve.json().get('status'))
assert r_approve.status_code == 200
assert r_approve.json().get('status') == 'approved'

# 10. Test Approved Pharmacy Login Now Works
r_approved_login = client.post('/api/auth/login', json={'email': 'suresh_unique_test@pharma.com', 'password': 'SafePassword123'})
print('10. Approved Pharmacy Login (Expect 200):', r_approved_login.status_code, r_approved_login.json().get('role'))
assert r_approved_login.status_code == 200
assert r_approved_login.json().get('role') == 'pharmacy_owner'

print('SUCCESS: ALL 10 END-TO-END SECURITY & VERIFICATION TESTS PASSED!')

