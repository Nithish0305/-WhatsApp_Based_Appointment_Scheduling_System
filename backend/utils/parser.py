from datetime import datetime, date, timedelta

CLINIC_START_HOUR = 9    # 9:00 AM
CLINIC_END_HOUR = 17     # 5:00 PM (last bookable slot is 4:00 PM, hour < 17)


def is_within_clinic_hours(slot: datetime) -> bool:
    """Returns True if the slot hour falls within 9:00 AM – 4:00 PM (hours 9–16)."""
    return CLINIC_START_HOUR <= slot.hour < CLINIC_END_HOUR


def build_slot_datetime(time_str: str, explicit_date=None) -> datetime:
    """
    Build a slot datetime from HH:MM string.
    - If explicit_date is given, use that date exactly (no auto-tomorrow logic).
    - Otherwise use today; if that time has already passed, use tomorrow.
    """
    hour, minute = map(int, time_str.split(":"))
    now = datetime.now()

    if explicit_date is not None:
        return datetime(explicit_date.year, explicit_date.month, explicit_date.day, hour, minute, 0)

    slot = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    if slot <= now:
        slot = slot + timedelta(days=1)
    return slot


def parse_time_to_datetime(time_str: str, base_date=None) -> datetime:
    """Legacy helper kept for compatibility."""
    if base_date is None:
        base_date = datetime.now().date()
    time_obj = datetime.strptime(time_str, "%H:%M").time()
    return datetime.combine(base_date, time_obj)
