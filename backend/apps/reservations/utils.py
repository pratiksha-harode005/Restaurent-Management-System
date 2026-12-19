from datetime import datetime, timedelta
import re
from django.utils import timezone


def normalize_table_code(val):
    if not val:
        return ''
    clean = re.sub(r'^Table\s*', '', str(val), flags=re.IGNORECASE).replace('-', '').strip().upper()
    if clean.isdigit():
        return f'T{clean.zfill(2)}'
    return clean


def normalize_date_str(date_val):
    """Parse common UI date formats ('2026-12-08', 'Tue, Dec 8, 2026', '16 Nov 2026', 'Nov 24, 2026') to YYYY-MM-DD."""
    if not date_val:
        return ''
    raw = str(date_val).strip()
    if re.match(r'^\d{4}-\d{2}-\d{2}$', raw):
        return raw

    for fmt in ('%a, %b %d, %Y', '%b %d, %Y', '%d %b %Y', '%d %B %Y', '%B %d, %Y', '%Y/%m/%d'):
        try:
            return datetime.strptime(raw, fmt).strftime('%Y-%m-%d')
        except ValueError:
            continue
    return raw


def parse_time_to_minutes(time_val, *, strict=False):
    """Parse '07:30 PM' or '19:30' into integer minutes from midnight."""
    if not time_val:
        if strict:
            raise ValueError('A reservation start time is required.')
        return 19 * 60 + 30
    raw = str(time_val).strip().upper()
    for fmt in ('%I:%M %p', '%I:%M%p', '%H:%M'):
        try:
            dt = datetime.strptime(raw, fmt)
            return dt.hour * 60 + dt.minute
        except ValueError:
            continue
    if strict:
        raise ValueError('Enter a valid reservation start time.')
    return 19 * 60 + 30


def reservation_start_minute(date_val, time_val):
    """Return a reservation's start as minutes on a continuous calendar timeline."""
    normalized_date = normalize_date_str(date_val)
    booking_date = datetime.strptime(normalized_date, '%Y-%m-%d').date()
    return booking_date.toordinal() * 1440 + parse_time_to_minutes(time_val, strict=True)


def compute_qr_schedule(date_val, time_val, duration_minutes=120):
    """Compute a QR activation window from 15 mins before booking to its end."""
    norm_date = normalize_date_str(date_val)
    slot_mins = parse_time_to_minutes(time_val)
    if not re.match(r'^\d{4}-\d{2}-\d{2}$', norm_date):
        return None, None
    try:
        base_dt = datetime.strptime(norm_date, '%Y-%m-%d') + timedelta(minutes=slot_mins)
        tz = timezone.get_current_timezone()
        aware_start = timezone.make_aware(base_dt - timedelta(minutes=15), tz)
        aware_end = timezone.make_aware(base_dt + timedelta(minutes=duration_minutes), tz)
        return aware_start, aware_end
    except Exception:
        return None, None


def reservation_intervals_overlap(start_a, duration_a, start_b, duration_b):
    """Return whether two booking intervals overlap; touching endpoints are allowed."""
    if start_a is None or start_b is None or duration_a <= 0 or duration_b <= 0:
        return False
    start_a = int(start_a)
    start_b = int(start_b)
    return start_a < start_b + int(duration_b) and start_b < start_a + int(duration_a)

