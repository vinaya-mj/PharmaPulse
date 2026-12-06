import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import logging
from datetime import datetime, timezone

from app.core.config import settings
from app.db.mongodb import MongoDBManager

logger = logging.getLogger(__name__)


def send_smtp_email(to_email: str, subject: str, body_text: str, body_html: str | None = None) -> bool:
    brevo_key = (settings.BREVO_API_KEY or "").strip().strip('"').strip("'")
    resend_key = (settings.RESEND_API_KEY or "").strip().strip('"').strip("'")
    if brevo_key or resend_key:
        try:
            from app.services.email_service import _send_via_https_api
            return _send_via_https_api(to_email, subject, body_text, body_html or f"<p>{body_text}</p>")
        except Exception as e:
            logger.warning(f"Failed to send notification email via HTTPS API to {to_email}: {e}")
            return False

    smtp_host = settings.effective_smtp_host
    smtp_port = settings.effective_smtp_port
    smtp_user = settings.effective_smtp_user
    smtp_pass = settings.effective_smtp_pass
    smtp_from = settings.effective_smtp_from
    if not smtp_host or not smtp_user or not smtp_pass:
        # SMTP not configured - silent success in dev/demo mode
        return False
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = smtp_from
        msg["To"] = to_email

        msg.attach(MIMEText(body_text, "plain"))
        if body_html:
            msg.attach(MIMEText(body_html, "html"))

        with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_user, [to_email], msg.as_string())
        return True
    except Exception as e:
        logger.warning(f"Failed to send email to {to_email}: {e}")
        return False


async def create_notification(
    db,
    user_id: int,
    category: str,
    title: str,
    message: str,
    send_email: bool = True,
    panel: str | None = None,
    link_url: str | None = None,
) -> dict:
    next_id = await MongoDBManager.get_next_id("notifications")
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")
    notif = {
        "id": next_id,
        "user_id": user_id,
        "category": category,
        "title": title,
        "message": message,
        "is_read": 0,
        "panel": panel,
        "link_url": link_url,
        "created_at": now_str,
    }
    await db["notifications"].insert_one(notif)

    if send_email:
        user = await db["users"].find_one({"id": user_id})
        if user and user.get("email"):
            email_sent = send_smtp_email(
                to_email=user["email"],
                subject=f"[PharmaPulse] {title}",
                body_text=f"Hello,\n\n{message}\n\n— PharmaPulse Team",
            )
            if email_sent:
                await db["notifications"].update_one(
                    {"id": next_id},
                    {"$set": {"email_sent": 1, "email_sent_at": now_str}}
                )

    return notif
