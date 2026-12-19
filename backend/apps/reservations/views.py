import re
import time
from datetime import datetime
from decimal import Decimal
from django.db import connection, transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Reservation, ReservationHistory
from .serializers import ReservationSerializer
from .utils import (
    normalize_date_str,
    normalize_table_code,
    parse_time_to_minutes,
    reservation_start_minute,
    reservation_intervals_overlap,
)

INACTIVE_STATUSES = (Reservation.STATUS_CANCELLED, Reservation.STATUS_COMPLETED)
MIN_RESERVATION_MINUTES = 15
RESERVATION_WRITE_LOCK_ID = 74190512


def _lock_reservation_writes():
    """Serialize schedule writes so concurrent requests cannot book the same table interval."""
    if connection.vendor == 'postgresql':
        with connection.cursor() as cursor:
            cursor.execute('SELECT pg_advisory_xact_lock(%s)', [RESERVATION_WRITE_LOCK_ID])


def _parse_duration_minutes(value, default=120):
    if value is None or value == '':
        value = default
    try:
        duration = int(value)
    except (TypeError, ValueError):
        return None, 'Enter the reservation duration in minutes.'
    if duration < MIN_RESERVATION_MINUTES:
        return None, 'Reservation duration must be at least 15 minutes.'
    return duration, None


def _validate_booking_window(date_str, time_str):
    normalized_date = normalize_date_str(date_str)
    try:
        booking_date = datetime.strptime(normalized_date, '%Y-%m-%d').date()
        start_minutes = parse_time_to_minutes(time_str, strict=True)
    except (TypeError, ValueError):
        return None, 'Enter a valid reservation date and start time.'

    weekday = booking_date.weekday()
    if weekday == 0:
        return None, 'Reservations are unavailable on Mondays.'
    if 1 <= weekday <= 4:
        opening_minutes = 10 * 60
        closing_minutes = 21 * 60
        day_label = 'Tuesday-Friday'
    else:
        opening_minutes = 9 * 60
        closing_minutes = 22 * 60
        day_label = 'Saturday-Sunday'

    if start_minutes < opening_minutes:
        opening_label = '10:00 AM' if opening_minutes == 10 * 60 else '09:00 AM'
        return None, f'On {day_label}, start times begin at {opening_label}.'
    if start_minutes > closing_minutes:
        closing_label = '09:00 PM' if closing_minutes == 21 * 60 else '10:00 PM'
        return None, f'On {day_label}, start times must be no later than {closing_label}.'
    return booking_date.toordinal() * 1440 + start_minutes, None


def _find_conflicting_reservation(table_number, date_str, time_str, duration_minutes=120, exclude_id=None):
    norm_table = normalize_table_code(table_number)
    target_mins = reservation_start_minute(date_str, time_str)

    qs = Reservation.objects.select_for_update().filter(
        table_number=norm_table,
    ).exclude(status__in=INACTIVE_STATUSES)

    if exclude_id:
        qs = qs.exclude(id=exclude_id)

    for existing in qs:
        existing_start = reservation_start_minute(existing.normalized_date, existing.reservation_time)
        if reservation_intervals_overlap(
            existing_start,
            existing.duration_minutes,
            target_mins,
            duration_minutes,
        ):
            return existing
    return None


def _parse_decimal(val, default=0):
    if val is None or val == '':
        return Decimal(str(default))
    if isinstance(val, (int, float, Decimal)):
        return Decimal(str(val))
    cleaned = re.sub(r'[^0-9.]', '', str(val))
    if not cleaned:
        return Decimal(str(default))
    return Decimal(cleaned)


def _parse_guests_count(data):
    if data.get('guestsCount') is not None:
        try:
            return max(1, int(data.get('guestsCount')))
        except (TypeError, ValueError):
            pass
    guests_raw = str(data.get('guests', '2'))
    match = re.search(r'\d+', guests_raw)
    return max(1, int(match.group(0))) if match else 2


@api_view(['GET'])
def health_check(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1, current_database()')
            row = cursor.fetchone()
        return Response({
            'status': 'ok',
            'connected': row is not None and row[0] == 1,
            'database': row[1] if row else 'neondb',
            'backend': 'django',
        })
    except Exception as exc:
        return Response(
            {'status': 'error', 'connected': False, 'error': str(exc)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(['GET', 'POST'])
def reservations_list_create(request):
    if request.method == 'GET':
        qs = Reservation.objects.prefetch_related('history_entries').all()

        date_param = request.query_params.get('date')
        table_param = request.query_params.get('table')
        status_param = request.query_params.get('status')
        email_param = request.query_params.get('email')
        user_id_param = request.query_params.get('userId')

        if date_param:
            qs = qs.filter(normalized_date=normalize_date_str(date_param))
        if table_param:
            qs = qs.filter(table_number=normalize_table_code(table_param))
        if status_param:
            qs = qs.filter(status__iexact=status_param.strip())
        if email_param:
            qs = qs.filter(email__iexact=email_param.strip())
        if user_id_param:
            qs = qs.filter(user_id=user_id_param.strip())

        serializer = ReservationSerializer(qs, many=True)
        return Response({'reservations': serializer.data})

    # POST: Create reservation with atomic double-booking prevention
    data = request.data or {}
    table_num = normalize_table_code(
        data.get('table') or data.get('tableNo') or data.get('table_number') or 'T01'
    )
    res_date = str(data.get('date') or data.get('reservation_date') or '').strip()
    res_time = str(data.get('time') or data.get('reservation_time') or '07:30 PM').strip()
    duration_minutes, duration_error = _parse_duration_minutes(
        data.get('durationMinutes', data.get('duration_minutes'))
    )

    if not res_date:
        return Response(
            {'error': 'Reservation date is required.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if duration_error:
        return Response({'error': duration_error}, status=status.HTTP_400_BAD_REQUEST)

    _, schedule_error = _validate_booking_window(res_date, res_time)
    if schedule_error:
        return Response({'error': schedule_error}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        _lock_reservation_writes()
        conflict = _find_conflicting_reservation(
            table_num,
            res_date,
            res_time,
            duration_minutes=duration_minutes,
        )
        if conflict:
            return Response(
                {
                    'error': (
                        f'Table {table_num} is already booked on {conflict.reservation_date} '
                        f'around {conflict.reservation_time} ({conflict.booking_ref}). '
                        'Please choose another time slot or table.'
                    ),
                    'code': 'DOUBLE_BOOKING',
                    'conflict': {
                        'id': conflict.id,
                        'bookingRef': conflict.booking_ref,
                        'table': conflict.table_number,
                        'date': conflict.reservation_date,
                        'time': conflict.reservation_time,
                        'durationMinutes': conflict.duration_minutes,
                    },
                },
                status=status.HTTP_409_CONFLICT,
            )

        res_id = str(data.get('id') or f'RES-{int(time.time() * 1000)}')
        booking_ref = str(data.get('bookingRef') or data.get('booking_ref') or f'LNR{str(int(time.time()))[-5:]}')
        guests_count = _parse_guests_count(data)
        guests_label = str(data.get('guests') or f'{guests_count} People')
        paid_val = _parse_decimal(
            data.get('paidAmount') if data.get('paidAmount') is not None else data.get('amountPaid'),
            default=0,
        )
        deposit_val = _parse_decimal(
            data.get('bookingDepositAmount') if data.get('bookingDepositAmount') is not None else paid_val,
            default=paid_val,
        )
        payment_status = str(data.get('paymentStatus') or data.get('payment_status') or 'Pending')
        portal = str(data.get('createdByPortal') or 'Customer')

        requested_status = str(data.get('status') or '')
        if not requested_status:
            requested_status = (
                Reservation.STATUS_PENDING
                if portal == 'Customer'
                else Reservation.STATUS_CONFIRMED
            )

        reservation = Reservation.objects.create(
            id=res_id,
            booking_ref=booking_ref,
            user_id=str(data.get('userId') or ''),
            customer_name=str(data.get('customerName') or data.get('customer_name') or 'Guest'),
            email=str(data.get('email') or ''),
            contact_number=str(data.get('contactNumber') or data.get('contact_number') or ''),
            experience=str(data.get('experience') or data.get('service') or 'Dinner Service'),
            service=str(data.get('service') or data.get('experience') or 'Dinner Service'),
            reservation_date=res_date,
            reservation_time=res_time,
            duration_minutes=duration_minutes,
            dining_preference=str(data.get('diningPreference') or data.get('dining_preference') or 'Main Dining'),
            dining_area=str(data.get('diningArea') or data.get('tableDetails', {}).get('area') or 'Main Dining'),
            table_number=table_num,
            seats=data.get('seats') if isinstance(data.get('seats'), list) else [],
            guests_count=guests_count,
            guests_label=guests_label,
            special_requests=str(data.get('specialRequests') or data.get('special_requests') or ''),
            payment_method=str(data.get('paymentMethod') or data.get('payment_method') or 'Card'),
            payment_status=payment_status,
            amount_paid=paid_val,
            booking_deposit_amount=deposit_val,
            razorpay_payment_id=str(data.get('razorpayPaymentId') or ''),
            razorpay_order_id=str(data.get('razorpayOrderId') or ''),
            status=requested_status,
            created_by_portal=portal,
        )

        ReservationHistory.objects.create(
            reservation=reservation,
            action='Created',
            actor_portal=portal,
            new_date=reservation.reservation_date,
            new_time=reservation.reservation_time,
            new_table=reservation.table_number,
            new_status=reservation.status,
            notes=f'Reservation created via {portal} portal (Payment: {reservation.payment_status}, QR: {reservation.qr_status}).',
        )

        from apps.orders.views import sync_table_qr_for_reservation
        sync_table_qr_for_reservation(reservation, actor_role=portal)

        serializer = ReservationSerializer(reservation)
        return Response({'reservation': serializer.data}, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PUT', 'PATCH', 'DELETE'])
def reservation_detail(request, pk):
    try:
        reservation = Reservation.objects.prefetch_related('history_entries').get(pk=pk)
    except Reservation.DoesNotExist:
        return Response({'error': 'Reservation not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response({'reservation': ReservationSerializer(reservation).data})

    if request.method == 'DELETE':
        with transaction.atomic():
            _lock_reservation_writes()
            reservation = Reservation.objects.select_for_update().get(pk=pk)
            reservation.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    data = request.data or {}
    actor_portal = str(data.get('actorPortal') or data.get('updatedByPortal') or 'Staff')

    with transaction.atomic():
        _lock_reservation_writes()
        locked = Reservation.objects.select_for_update().get(pk=pk)
        prev_date = locked.reservation_date
        prev_time = locked.reservation_time
        prev_table = locked.table_number
        prev_status = locked.status

        next_date = str(data.get('date') or locked.reservation_date)
        next_time = str(data.get('time') or locked.reservation_time)
        next_table = normalize_table_code(data.get('table') or data.get('tableNo') or locked.table_number)
        next_status = str(data.get('status') or locked.status)
        duration_minutes, duration_error = _parse_duration_minutes(
            data.get('durationMinutes', data.get('duration_minutes', locked.duration_minutes))
        )
        if duration_error:
            return Response({'error': duration_error}, status=status.HTTP_400_BAD_REQUEST)

        slot_changed = (
            normalize_date_str(next_date) != locked.normalized_date
            or next_time.strip() != locked.reservation_time
            or next_table != locked.table_number
            or duration_minutes != locked.duration_minutes
            or (prev_status in INACTIVE_STATUSES and next_status not in INACTIVE_STATUSES)
        )

        if slot_changed and next_status not in INACTIVE_STATUSES:
            _, schedule_error = _validate_booking_window(next_date, next_time)
            if schedule_error:
                return Response({'error': schedule_error}, status=status.HTTP_400_BAD_REQUEST)
            conflict = _find_conflicting_reservation(
                next_table,
                next_date,
                next_time,
                duration_minutes=duration_minutes,
                exclude_id=locked.id,
            )
            if conflict:
                return Response(
                    {
                        'error': (
                            f'Table {next_table} is already booked on {conflict.reservation_date} '
                            f'around {conflict.reservation_time} ({conflict.booking_ref}).'
                        ),
                        'code': 'DOUBLE_BOOKING',
                    },
                    status=status.HTTP_409_CONFLICT,
                )

        locked.reservation_date = next_date
        locked.reservation_time = next_time
        locked.duration_minutes = duration_minutes
        locked.table_number = next_table
        locked.status = next_status

        if 'guests' in data or 'guestsCount' in data:
            locked.guests_count = _parse_guests_count(data)
            locked.guests_label = str(data.get('guests') or f'{locked.guests_count} People')
        if 'specialRequests' in data:
            locked.special_requests = str(data.get('specialRequests') or '')
        if 'paymentStatus' in data:
            locked.payment_status = str(data.get('paymentStatus'))
        if 'paymentMethod' in data:
            locked.payment_method = str(data.get('paymentMethod'))
        if 'cancelReason' in data:
            locked.cancel_reason = str(data.get('cancelReason') or '')
        if 'diningArea' in data:
            locked.dining_area = str(data.get('diningArea') or locked.dining_area)
        if 'diningPreference' in data:
            locked.dining_preference = str(data.get('diningPreference') or locked.dining_preference)
        if 'seats' in data and isinstance(data.get('seats'), list):
            locked.seats = data.get('seats')

        locked.save()

        action_name = 'Updated'
        if next_status == Reservation.STATUS_CANCELLED and prev_status != Reservation.STATUS_CANCELLED:
            action_name = 'Cancelled'
        elif next_status == Reservation.STATUS_CONFIRMED and prev_status != Reservation.STATUS_CONFIRMED:
            action_name = 'Confirmed'
        elif slot_changed:
            action_name = 'Rescheduled'

        ReservationHistory.objects.create(
            reservation=locked,
            action=action_name,
            actor_portal=actor_portal,
            previous_date=prev_date,
            previous_time=prev_time,
            previous_table=prev_table,
            new_date=locked.reservation_date,
            new_time=locked.reservation_time,
            new_table=locked.table_number,
            previous_status=prev_status,
            new_status=locked.status,
            notes=str(data.get('notes') or f'{action_name} via {actor_portal} portal (QR: {locked.qr_status}).'),
        )

        from apps.orders.views import sync_table_qr_for_reservation
        sync_table_qr_for_reservation(locked, actor_role=actor_portal)

        return Response({'reservation': ReservationSerializer(locked).data})


@api_view(['POST'])
def reservation_confirm(request, pk):
    from apps.orders.views import ALLOWED_STAFF_ROLES, resolve_actor_role, sync_table_qr_for_reservation

    data = request.data or {}
    actor_portal = str(data.get('actorPortal') or 'Staff')
    actor_role = resolve_actor_role(request, default_role=actor_portal)
    if actor_role not in ALLOWED_STAFF_ROLES:
        return Response(
            {'error': f'Role "{actor_role}" is not authorized to confirm reservations.', 'code': 'UNAUTHORIZED_ROLE'},
            status=status.HTTP_403_FORBIDDEN,
        )

    with transaction.atomic():
        _lock_reservation_writes()
        try:
            locked = Reservation.objects.select_for_update().get(pk=pk)
        except Reservation.DoesNotExist:
            return Response({'error': 'Reservation not found.'}, status=status.HTTP_404_NOT_FOUND)

        prev_status = locked.status
        if prev_status in INACTIVE_STATUSES:
            _, schedule_error = _validate_booking_window(
                locked.reservation_date,
                locked.reservation_time,
            )
            if schedule_error:
                return Response({'error': schedule_error}, status=status.HTTP_400_BAD_REQUEST)
            conflict = _find_conflicting_reservation(
                locked.table_number,
                locked.reservation_date,
                locked.reservation_time,
                duration_minutes=locked.duration_minutes,
                exclude_id=locked.id,
            )
            if conflict:
                return Response(
                    {'error': f'Cannot confirm: Table {locked.table_number} is already booked for this slot.', 'code': 'DOUBLE_BOOKING'},
                    status=status.HTTP_409_CONFLICT,
                )

        locked.status = Reservation.STATUS_CONFIRMED
        locked.cancel_reason = ''
        locked.save()

        ReservationHistory.objects.create(
            reservation=locked,
            action='Confirmed',
            actor_portal=actor_portal,
            previous_date=locked.reservation_date,
            previous_time=locked.reservation_time,
            previous_table=locked.table_number,
            new_date=locked.reservation_date,
            new_time=locked.reservation_time,
            new_table=locked.table_number,
            previous_status=prev_status,
            new_status=locked.status,
            notes=f'Confirmed via {actor_portal} portal. Table QR activated for slot.',
        )
        sync_table_qr_for_reservation(locked, actor_role=actor_role)
        return Response({'reservation': ReservationSerializer(locked).data})


@api_view(['POST'])
def reservation_cancel(request, pk):
    data = request.data or {}
    actor_portal = str(data.get('actorPortal') or 'Customer')
    reason = str(data.get('reason') or data.get('cancelReason') or f'Cancelled via {actor_portal} portal')

    with transaction.atomic():
        _lock_reservation_writes()
        try:
            locked = Reservation.objects.select_for_update().get(pk=pk)
        except Reservation.DoesNotExist:
            return Response({'error': 'Reservation not found.'}, status=status.HTTP_404_NOT_FOUND)

        prev_status = locked.status
        locked.status = Reservation.STATUS_CANCELLED
        locked.cancel_reason = reason
        locked.save()

        ReservationHistory.objects.create(
            reservation=locked,
            action='Cancelled',
            actor_portal=actor_portal,
            previous_date=locked.reservation_date,
            previous_time=locked.reservation_time,
            previous_table=locked.table_number,
            new_date=locked.reservation_date,
            new_time=locked.reservation_time,
            new_table=locked.table_number,
            previous_status=prev_status,
            new_status=locked.status,
            notes=f'{reason} (QR cancelled & slot released).',
        )
        from apps.orders.views import sync_table_qr_for_reservation
        sync_table_qr_for_reservation(locked, actor_role=actor_portal)
        return Response({'reservation': ReservationSerializer(locked).data})


@api_view(['POST'])
def reservation_reschedule(request, pk):
    data = request.data or {}
    actor_portal = str(data.get('actorPortal') or 'Staff')

    with transaction.atomic():
        _lock_reservation_writes()
        try:
            locked = Reservation.objects.select_for_update().get(pk=pk)
        except Reservation.DoesNotExist:
            return Response({'error': 'Reservation not found.'}, status=status.HTTP_404_NOT_FOUND)

        prev_date = locked.reservation_date
        prev_time = locked.reservation_time
        prev_table = locked.table_number
        prev_status = locked.status

        new_date = str(data.get('date') or locked.reservation_date)
        new_time = str(data.get('time') or locked.reservation_time)
        new_table = normalize_table_code(data.get('table') or data.get('tableNo') or locked.table_number)
        duration_minutes, duration_error = _parse_duration_minutes(
            data.get('durationMinutes', data.get('duration_minutes', locked.duration_minutes))
        )
        if duration_error:
            return Response({'error': duration_error}, status=status.HTTP_400_BAD_REQUEST)

        _, schedule_error = _validate_booking_window(new_date, new_time)
        if schedule_error:
            return Response({'error': schedule_error}, status=status.HTTP_400_BAD_REQUEST)

        conflict = _find_conflicting_reservation(
            new_table,
            new_date,
            new_time,
            duration_minutes=duration_minutes,
            exclude_id=locked.id,
        )
        if conflict:
            return Response(
                {
                    'error': (
                        f'Table {new_table} is already reserved on {conflict.reservation_date} '
                        f'around {conflict.reservation_time} ({conflict.booking_ref}).'
                    ),
                    'code': 'DOUBLE_BOOKING',
                },
                status=status.HTTP_409_CONFLICT,
            )

        locked.reservation_date = new_date
        locked.reservation_time = new_time
        locked.duration_minutes = duration_minutes
        locked.table_number = new_table
        if 'guests' in data or 'guestsCount' in data:
            locked.guests_count = _parse_guests_count(data)
            locked.guests_label = str(data.get('guests') or f'{locked.guests_count} People')
        if 'diningArea' in data:
            locked.dining_area = str(data.get('diningArea') or locked.dining_area)
        if 'diningPreference' in data:
            locked.dining_preference = str(data.get('diningPreference') or locked.dining_preference)
        if 'seats' in data and isinstance(data.get('seats'), list):
            locked.seats = data.get('seats')

        locked.status = str(data.get('status') or Reservation.STATUS_RESCHEDULED)
        locked.save()

        ReservationHistory.objects.create(
            reservation=locked,
            action='Rescheduled',
            actor_portal=actor_portal,
            previous_date=prev_date,
            previous_time=prev_time,
            previous_table=prev_table,
            new_date=locked.reservation_date,
            new_time=locked.reservation_time,
            new_table=locked.table_number,
            previous_status=prev_status,
            new_status=locked.status,
            notes=f'Rescheduled via {actor_portal} portal. QR schedule updated.',
        )
        from apps.orders.views import sync_table_qr_for_reservation
        sync_table_qr_for_reservation(locked, actor_role=actor_portal)
        return Response({'reservation': ReservationSerializer(locked).data})


@api_view(['GET'])
def reservation_availability(request):
    date_param = request.query_params.get('date', '')
    time_param = request.query_params.get('time', '')
    norm_date = normalize_date_str(date_param)
    duration_minutes, duration_error = _parse_duration_minutes(
        request.query_params.get('durationMinutes', request.query_params.get('duration_minutes'))
    )
    if duration_error:
        return Response({'error': duration_error}, status=status.HTTP_400_BAD_REQUEST)

    if time_param:
        target_mins, schedule_error = _validate_booking_window(date_param, time_param)
        if schedule_error:
            return Response({'error': schedule_error}, status=status.HTTP_400_BAD_REQUEST)
    else:
        target_mins = None

    qs = Reservation.objects.exclude(status__in=INACTIVE_STATUSES)
    if norm_date and target_mins is None:
        qs = qs.filter(normalized_date=norm_date)
    exclude_id = request.query_params.get('excludeId') or request.query_params.get('exclude_id')
    if exclude_id:
        qs = qs.exclude(id=exclude_id)

    booked_tables = set()
    booked_slots = []
    for r in qs:
        reservation_start = reservation_start_minute(r.normalized_date, r.reservation_time)
        booked_slots.append({
            'id': r.id,
            'table': r.table_number,
            'date': r.reservation_date,
            'normalizedDate': r.normalized_date,
            'time': r.reservation_time,
            'slotMinutes': r.slot_minutes,
            'durationMinutes': r.duration_minutes,
            'endsAtMinute': r.slot_minutes + r.duration_minutes,
            'startTimelineMinute': reservation_start,
            'endTimelineMinute': reservation_start + r.duration_minutes,
            'status': r.status,
        })
        if target_mins is None or reservation_intervals_overlap(
            reservation_start,
            r.duration_minutes,
            target_mins,
            duration_minutes,
        ):
            booked_tables.add(r.table_number)

    return Response({
        'date': norm_date,
        'time': time_param,
        'durationMinutes': duration_minutes,
        'bookedTables': sorted(booked_tables),
        'bookedSlots': booked_slots,
        'checkedAt': timezone.now().isoformat(),
    })


@api_view(['GET', 'POST'])
def orders_compat(request):
    return Response({'orders': [], 'ok': True}, status=status.HTTP_200_OK if request.method == 'GET' else status.HTTP_201_CREATED)

