import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import logging
from datetime import datetime, timezone

from app.core.config import settings
from app.db.mongodb import MongoDBManager

logger = logging.getLogger(__name__)


def send_smtp_email(to_email: str, subject: str, body_text: str, body_html: str | None = None) -> bool:
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        # SMTP not configured - silent success in dev/demo mode
        return False
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.SMTP_FROM
        msg["To"] = to_email

        msg.attach(MIMEText(body_text, "plain"))
        if body_html:
            msg.attach(MIMEText(body_html, "html"))

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            server.starttls()
            if settings.SMTP_PASS:
                server.login(settings.SMTP_USER, settings.SMTP_PASS)
            server.sendmail(settings.SMTP_FROM, [to_email], msg.as_string())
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
