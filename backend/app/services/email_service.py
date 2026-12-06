import html
import json
import logging
import smtplib
import ssl
import urllib.error
import urllib.request
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr, formatdate, make_msgid

from fastapi import HTTPException, status
from app.core.config import settings

logger = logging.getLogger("pharmapulse.email")


def _send_via_https_api(to_email: str, subject: str, body_text: str, body_html: str) -> bool:
    """Send email over HTTPS (port 443) via Brevo or Resend when SMTP ports are blocked."""
    brevo_key = (settings.BREVO_API_KEY or "").strip().strip('"').strip("'")
    resend_key = (settings.RESEND_API_KEY or "").strip().strip('"').strip("'")
    sender_email = settings.effective_smtp_user or "noreply@pharmapulse.health"

    if brevo_key:
        if brevo_key.startswith("xsmtpsib-"):
            raise ValueError(
                "BREVO_API_KEY is a Brevo SMTP key (xsmtpsib-...) instead of a Brevo v3 REST API key (xkeysib-...). "
                "Generate an API key under Brevo -> SMTP & API -> API Keys."
            )
        payload = json.dumps({
            "sender": {"name": "PharmaPulse Security", "email": sender_email},
            "to": [{"email": to_email}],
            "subject": subject,
            "htmlContent": body_html,
            "textContent": body_text,
        }).encode("utf-8")
        req = urllib.request.Request(
            "https://api.brevo.com/v3/smtp/email",
            data=payload,
            headers={
                "api-key": brevo_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            return 200 <= resp.status < 300

    if resend_key:
        from_addr = settings.effective_smtp_from or "PharmaPulse Security <onboarding@resend.dev>"
        payload = json.dumps({
            "from": from_addr,
            "to": [to_email],
            "subject": subject,
            "html": body_html,
            "text": body_text,
        }).encode("utf-8")
        req = urllib.request.Request(
            "https://api.resend.com/emails",
            data=payload,
            headers={
                "Authorization": f"Bearer {resend_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            return 200 <= resp.status < 300

    return False


def _mask_email(val: str | None) -> str:
    """Mask email for privacy and security in logs (e.g. mj***2@gmail.com)."""
    if not val or "@" not in val:
        return "***"
    local, domain = val.split("@", 1)
    if len(local) <= 2:
        masked_local = local[:1] + "***"
    else:
        masked_local = local[:2] + "***" + local[-1:]
    return f"{masked_local}@{domain}"


def generate_otp_email_html(otp: str, purpose: str = "registration") -> str:
    purpose_titles = {
        "registration": "Registration Email Verification",
        "reverification": "Account Email Reverification",
        "password_reset": "Password Reset Authorization",
        "password_change": "Password Change Verification",
    }

    purpose_descriptions = {
        "registration": "Thank you for registering with PharmaPulse Healthcare Network. Please use the verification code below to confirm ownership of this Gmail address.",
        "reverification": "A request was made to re-verify your PharmaPulse account email address. Please enter the verification code below.",
        "password_reset": "We received a request to reset your PharmaPulse account password. Enter this verification code to prove your identity and set a new password.",
        "password_change": "A security request was initiated to update your PharmaPulse account password. Please enter this verification code to authorize the password change.",
    }

    title = purpose_titles.get(purpose, "Email Verification")
    description = purpose_descriptions.get(
        purpose,
        "Please use the one-time security code below to complete your PharmaPulse verification.",
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PharmaPulse Security Verification</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 40px 15px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 520px; background-color: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(15, 39, 68, 0.08); overflow: hidden;">
          <!-- Top Header -->
          <tr>
            <td style="background-color: #0f2744; padding: 32px 30px; text-align: center;">
              <div style="display: inline-block;">
                <span style="font-size: 26px; font-weight: 900; color: #ffffff; letter-spacing: -0.5px;">Pharma<span style="color: #10b981;">Pulse</span></span>
              </div>
              <p style="margin: 8px 0 0; color: #94a3b8; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px;">Healthcare AI Platform & Dispensary Network</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 35px 30px 25px;">
              <span style="display: inline-block; padding: 4px 12px; background-color: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px;">{html.escape(title)}</span>
              
              <h1 style="margin: 0 0 12px; font-size: 20px; font-weight: 800; color: #0f2744; line-height: 1.3;">Your 6-Digit Verification Code</h1>
              
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #475569;">
                {html.escape(description)}
              </p>

              <!-- OTP Code Display Card -->
              <div style="background-color: #f0fdf4; border: 2px dashed #10b981; border-radius: 16px; padding: 24px 20px; text-align: center; margin-bottom: 20px;">
                <span style="font-family: 'Courier New', Courier, monospace; font-size: 40px; font-weight: 900; letter-spacing: 10px; color: #047857; display: block; padding-left: 10px;">{html.escape(otp)}</span>
                <span style="display: inline-block; margin-top: 10px; font-size: 12px; font-weight: 700; color: #065f46; background-color: #d1fae5; padding: 3px 10px; border-radius: 6px;">Valid for 5 minutes only</span>
              </div>

              <!-- Spam Folder Guidance -->
              <div style="background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 12px; padding: 14px 16px; margin-bottom: 20px; text-align: left;">
                <p style="margin: 0 0 4px; font-size: 12px; font-weight: 800; color: #92400e; display: flex; align-items: center; gap: 4px;">
                  Can't find this message in your Primary Inbox?
                </p>
                <p style="margin: 0; font-size: 12px; color: #b45309; line-height: 1.5;">
                  Please check your <strong>Spam / Junk folder</strong> or Promotions tab. If found in spam, click <em>"Report not spam"</em> to ensure future alerts reach your inbox.
                </p>
              </div>

              <!-- Security Notice -->
              <div style="background-color: #f8fafc; border-radius: 12px; padding: 14px 16px; margin-bottom: 24px; border: 1px solid #e2e8f0;">
                <p style="margin: 0 0 4px; font-size: 12px; font-weight: 700; color: #0f2744;">Security Advisory:</p>
                <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.5;">Never share this verification code with anyone. PharmaPulse administrators and support staff will never ask for your code or account password.</p>
              </div>

              <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5;">
                If you did not request this verification code, please ignore this email or review your account security settings.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 30px; background-color: #f8fafc; border-top: 1px solid #f1f5f9; text-align: center;">
              <p style="margin: 0; font-size: 11px; color: #94a3b8; line-height: 1.5;">
                &copy; 2026 PharmaPulse Healthcare Network. All rights reserved.<br>
                AI-Powered Medicine Shortage Prediction & Expiry Reduction System
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def send_otp_email(to_email: str, otp: str, purpose: str = "registration") -> bool:
    """Send verification OTP email via Gmail SMTP (port 587 STARTTLS) with Google App Password.
    
    Guarantees every valid OTP request sends an email to the recipient.
    Validates SMTP credentials, authenticates, catches connection and auth errors, and logs delivery
    without exposing credentials or plaintext OTPs in logs.
    """
    clean_email = to_email.lower().strip()
    smtp_user = settings.effective_smtp_user
    smtp_pass = settings.effective_smtp_pass
    smtp_host = settings.effective_smtp_host
    smtp_port = settings.effective_smtp_port

    masked_user = _mask_email(smtp_user)
    masked_recipient = _mask_email(clean_email)

    # Check HTTPS API providers first (port 443, works on Render Free Tier where SMTP ports are blocked)
    has_https_provider = bool(
        (settings.BREVO_API_KEY or "").strip().strip('"').strip("'")
        or (settings.RESEND_API_KEY or "").strip().strip('"').strip("'")
    )

    # If SMTP credentials and HTTPS providers are missing, check DEV_MOCK_OTP
    if (not smtp_user or not smtp_pass) and not has_https_provider:
        if settings.DEV_MOCK_OTP:
            logger.info(f"[DEV_MOCK_OTP] Mock OTP generated for {masked_recipient} (purpose={purpose})")
            return True

        logger.error("Gmail SMTP credentials missing in backend/.env (SMTP_USER / SMTP_PASS)")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Email delivery service is not configured on the server. "
                "Please configure SMTP_USER (your Gmail address) and SMTP_PASS (16-character Google App Password) "
                "in backend/.env."
            ),
        )

    # Secure logging without exposing credentials or OTP
    logger.info(
        f"[SMTP DISPATCH] Starting OTP email delivery | Recipient: {masked_recipient} | "
        f"SMTP: {smtp_host}:{smtp_port} | From: {masked_user} | Purpose: {purpose}"
    )

    subject_prefixes = {
        "registration": "Verify your email",
        "reverification": "Email Reverification Code",
        "password_reset": "Password Reset Code",
        "password_change": "Password Change Verification Code",
    }
    prefix = subject_prefixes.get(purpose, "Verification Code")
    subject = f"PharmaPulse: {otp} is your {prefix}"

    body_text = (
        f"PharmaPulse Security Verification\n\n"
        f"Your one-time 6-digit verification code is: {otp}\n\n"
        f"This code is valid for 5 minutes only.\n\n"
        f"Never share this code with anyone.\n"
        f"If you did not receive this email in your primary inbox, please check your Spam / Junk folder.\n\n"
        f"- PharmaPulse Healthcare Network"
    )
    body_html = generate_otp_email_html(otp, purpose)

    if has_https_provider:
        try:
            if _send_via_https_api(clean_email, subject, body_text, body_html):
                logger.info(f"Successfully dispatched OTP email via HTTPS API to {masked_recipient}")
                return True
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="HTTPS email API returned a non-success response.",
            )
        except HTTPException:
            raise
        except urllib.error.HTTPError as http_err:
            err_body = http_err.read().decode("utf-8", "ignore")
            logger.error(f"HTTPS email API HTTP {http_err.code} for {masked_recipient}: {err_body}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Email API delivery failed (HTTP {http_err.code}): {err_body}",
            )
        except Exception as api_err:
            logger.error(f"HTTPS email API dispatch failed for {masked_recipient}: {api_err}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Email API delivery failed: {api_err}",
            )

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = formataddr(("PharmaPulse Security", smtp_user))
    msg["To"] = clean_email
    msg["Reply-To"] = smtp_user
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain="pharmapulse.health")
    msg["X-Entity-Ref-ID"] = f"pharmapulse-{purpose}-{make_msgid().strip('<>')}"

    msg.attach(MIMEText(body_text, "plain", "utf-8"))
    msg.attach(MIMEText(body_html, "html", "utf-8"))

    # 1. Establish TCP Connection (Timeout: 20 seconds), with port 465 SSL fallback
    use_ssl_465 = False
    try:
        logger.info(f"Connecting to Gmail SMTP server {smtp_host}:{smtp_port}...")
        server = smtplib.SMTP(smtp_host, smtp_port, timeout=15)
        server.ehlo()
    except (smtplib.SMTPConnectError, TimeoutError, OSError) as conn_err:
        logger.warning(f"Port {smtp_port} failed ({conn_err}); trying SSL port 465...")
        try:
            server = smtplib.SMTP_SSL(smtp_host, 465, timeout=15, context=ssl.create_default_context())
            server.ehlo()
            use_ssl_465 = True
        except Exception as ssl_err:
            logger.error(f"TCP connection failed to {smtp_host}:{smtp_port} and 465: {ssl_err}")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail=(
                    f"Could not connect to Gmail SMTP server ({smtp_host}:{smtp_port}/465). "
                    "Outbound SMTP ports may be blocked on this hosting tier. "
                    "Configure BREVO_API_KEY or RESEND_API_KEY (HTTPS port 443) for Render Free Tier."
                ),
            )

    # 2. Upgrade to TLS with Secure SSL Context (skip if already connected via SMTP_SSL 465)
    if not use_ssl_465:
        try:
            logger.info(f"Negotiating STARTTLS with {smtp_host}:{smtp_port}...")
            ssl_context = ssl.create_default_context()
            server.starttls(context=ssl_context)
            server.ehlo()
        except Exception as tls_err:
            logger.error(f"STARTTLS upgrade failed with {smtp_host}: {tls_err}")
            try:
                server.close()
            except Exception:
                pass
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"TLS encryption failed with Gmail SMTP server ({smtp_host}). Error: {str(tls_err)}",
            )

    # 3. SMTP Authentication
    try:
        logger.info(f"Authenticating with Gmail SMTP as {masked_user}...")
        server.login(smtp_user, smtp_pass)
        logger.info(f"Gmail SMTP authentication successful for {masked_user}")
    except (smtplib.SMTPAuthenticationError, smtplib.SMTPServerDisconnected) as auth_err:
        clean_pwd = smtp_pass.replace(" ", "").strip()
        pwd_len = len(clean_pwd)
        hint = ""
        if pwd_len != 16 or not clean_pwd.isalpha():
            hint = (
                f" Note: The configured SMTP_PASS has {pwd_len} characters. "
                "Google requires a dedicated 16-letter App Password (e.g. 'abcd efgh ijkl mnop'), "
                "NOT your normal Gmail account password. "
                "Generate one at: https://myaccount.google.com/apppasswords"
            )

        logger.error(f"Gmail SMTP authentication failed for {masked_user}: {type(auth_err).__name__}")
        try:
            server.close()
        except Exception:
            pass
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                f"Gmail SMTP authentication failed for account '{masked_user}'. "
                f"Google rejected the credentials.{hint} "
                "Please verify: 1) 2-Step Verification is ON in your Google Account, "
                "and 2) You are using a 16-character Google App Password in backend/.env."
            ),
        )

    # 4. Message Dispatch
    try:
        logger.info(f"Dispatching OTP email to {masked_recipient}...")
        rejected = server.sendmail(smtp_user, [clean_email], msg.as_string())
        if rejected:
            logger.error(f"Gmail SMTP rejected destination address: {rejected}")
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Gmail SMTP rejected destination address '{masked_recipient}'. Please verify the email address.",
            )

        try:
            server.quit()
        except Exception:
            pass

        logger.info(f"Successfully dispatched OTP verification email to {masked_recipient}")
        return True

    except HTTPException:
        raise
    except smtplib.SMTPRecipientsRefused as e:
        logger.error(f"Recipient address rejected by Gmail for {masked_recipient}: {e}")
        try:
            server.close()
        except Exception:
            pass
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Gmail SMTP rejected destination address '{masked_recipient}'. Please check the email spelling.",
        )
    except Exception as send_err:
        logger.error(f"SMTP delivery error when dispatching to {masked_recipient}: {send_err}")
        try:
            server.close()
        except Exception:
            pass
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"SMTP delivery error from mail server: {str(send_err)}",
        )
