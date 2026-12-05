from datetime import date

DEFAULT_WARNING_DAYS = 30


def days_remaining(expiry: date, today: date | None = None) -> int:
    return (expiry - (today or date.today())).days


def expiry_status(expiry: date, warning_days: int = DEFAULT_WARNING_DAYS, today: date | None = None) -> str:
    """expired | expiring_soon | ok.  A batch is expired from the day AFTER its expiry date;
    to be safe we treat the expiry date itself as unsellable (days < 1)."""
    d = days_remaining(expiry, today)
    if d < 1:
        return "expired"
    if d <= warning_days:
        return "expiring_soon"
    return "ok"


def is_sellable(expiry: date, quantity: int, today: date | None = None) -> bool:
    return quantity > 0 and expiry_status(expiry, 0, today) != "expired"
