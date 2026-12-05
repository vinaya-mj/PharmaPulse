"""PharmaPulse - Live Gmail SMTP Diagnostic and Testing Script

Run this script to verify your Gmail SMTP configuration:
  python backend\test_smtp_live.py <optional_test_recipient>
"""
import os
import sys

# Auto-activate local venv if running with global Python
backend_dir = os.path.dirname(os.path.abspath(__file__))
venv_python = os.path.join(backend_dir, "venv312", "Scripts", "python.exe")
if os.path.exists(venv_python) and os.path.abspath(sys.executable).lower() != os.path.abspath(venv_python).lower():
    import subprocess
    sys.exit(subprocess.call([venv_python] + sys.argv))

# Ensure backend directory is in sys.path
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import smtplib
import ssl
from app.core.config import settings
from app.services.email_service import send_otp_email, _mask_email

print("=" * 60)
print("[PHARMAPULSE] Gmail SMTP Configuration Diagnostic")
print("=" * 60)

host = settings.effective_smtp_host
port = settings.effective_smtp_port
user = settings.effective_smtp_user
pwd = settings.effective_smtp_pass
from_addr = settings.effective_smtp_from

masked_user = _mask_email(user)
pwd_len = len(pwd) if pwd else 0

print(f"SMTP Host: {host}")
print(f"SMTP Port: {port}")
print(f"SMTP User / Gmail: {masked_user if user else '[WARNING] NOT SET (Please set in backend/.env)'}")
print(f"SMTP Password / App Pwd: {'*' * pwd_len if pwd else '[WARNING] NOT SET'} (length={pwd_len})")
print(f"SMTP From: {from_addr}")

if not user or not pwd:
    print("\n[ERROR] SMTP credentials are not configured.")
    print("Please open backend/.env and configure:")
    print("  SMTP_HOST=smtp.gmail.com")
    print("  SMTP_PORT=587")
    print("  SMTP_USER=your_email@gmail.com")
    print("  SMTP_PASS=your_16_digit_app_password")
    print("\nHow to get a Google App Password:")
    print("  1. Go to your Google Account -> Security")
    print("  2. Turn ON '2-Step Verification'")
    print("  3. Search for 'App Passwords' in the search bar")
    print("  4. Create an App Name (e.g. 'PharmaPulse')")
    print("  5. Copy the 16-character password into backend/.env")
    sys.exit(1)

if pwd_len != 16 or not pwd.isalpha():
    print(f"\n[WARNING] Your configured password has {pwd_len} characters.")
    print("Google SMTP does NOT accept regular Gmail passwords.")
    print("It requires a dedicated 16-letter Google App Password (e.g. 'abcd efgh ijkl mnop').")
    print("Generate one at: https://myaccount.google.com/apppasswords\n")

test_recipient = sys.argv[1] if len(sys.argv) > 1 else user

print(f"Testing SMTP connection to {host}:{port} and sending test email to {_mask_email(test_recipient)}...")

try:
    print("1. Connecting to SMTP host...")
    server = smtplib.SMTP(host, port, timeout=20)
    server.ehlo()
    print("   [OK] Connected to SMTP server")

    print("2. Upgrading to TLS (STARTTLS with SSL context)...")
    ssl_context = ssl.create_default_context()
    server.starttls(context=ssl_context)
    server.ehlo()
    print("   [OK] STARTTLS encryption established")

    print("3. Authenticating with Gmail...")
    try:
        server.login(user, pwd)
        print("   [OK] Authentication successful!")
        server.quit()
    except (smtplib.SMTPAuthenticationError, smtplib.SMTPServerDisconnected) as auth_err:
        print(f"\n[AUTHENTICATION FAILED] {auth_err}")
        print("Google rejected the password. Please verify:")
        print("1) '2-Step Verification' is ON in your Google Account.")
        print("2) You generated an App Password at https://myaccount.google.com/apppasswords")
        print("3) You set SMTP_PASS to that 16-letter App Password in backend/.env, NOT your personal account password.")
        sys.exit(1)

    # Now test full send_otp_email function
    print(f"\n4. Sending actual PharmaPulse test verification email to {_mask_email(test_recipient)}...")
    send_otp_email(to_email=test_recipient, otp="789012", purpose="registration")
    print("\n[SUCCESS] Verification email was accepted and sent to your Gmail inbox.")
    print("Please check your Primary inbox and Spam/Junk folder.")

except Exception as e:
    print(f"\n[FAILED] {type(e).__name__}: {e}")
    sys.exit(1)
