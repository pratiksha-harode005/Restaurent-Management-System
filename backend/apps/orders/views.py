import random
import time
from decimal import Decimal
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from apps.reservations.models import Reservation
from apps.reservations.utils import normalize_table_code
from .models import Customer, Order, OrderItem, Payment, RestaurantTable, StatusAuditLog, TableQR
from .serializers import OrderSerializer, PaymentSerializer, TableQRSerializer


ALLOWED_ORDER_ROLES = {'Customer', 'Waiter', 'Admin', 'Manager'}
ALLOWED_PAYMENT_ROLES = {'Customer', 'Reception', 'Waiter', 'Admin', 'Manager'}
ALLOWED_STAFF_ROLES = {'Reception', 'Admin', 'Manager', 'Staff'}
ALLOWED_ORDER_EDIT_ROLES = {'Waiter', 'Admin', 'Manager', 'Customer'}

ORDER_TRANSITIONS = {
    Order.STATUS_PLACED: {
        Order.STATUS_PREPARING: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_ON_HOLD: {'Kitchen', 'Admin', 'Manager'},
        Order.STATUS_DELAYED: {'Kitchen', 'Admin', 'Manager'},
        Order.STATUS_READY: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_SERVED: {'Waiter', 'Admin', 'Manager'},
        Order.STATUS_COMPLETED: {'Waiter', 'Admin', 'Manager', 'Customer'},
    },
    Order.STATUS_PREPARING: {
        Order.STATUS_PLACED: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_READY: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_ON_HOLD: {'Kitchen', 'Admin', 'Manager'},
        Order.STATUS_DELAYED: {'Kitchen', 'Admin', 'Manager'},
        Order.STATUS_SERVED: {'Waiter', 'Admin', 'Manager'},
        Order.STATUS_COMPLETED: {'Waiter', 'Admin', 'Manager', 'Customer'},
    },
    Order.STATUS_ON_HOLD: {
        Order.STATUS_PLACED: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_PREPARING: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_DELAYED: {'Kitchen', 'Admin', 'Manager'},
        Order.STATUS_READY: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_SERVED: {'Waiter', 'Admin', 'Manager'},
        Order.STATUS_COMPLETED: {'Waiter', 'Admin', 'Manager', 'Customer'},
    },
    Order.STATUS_DELAYED: {
        Order.STATUS_PLACED: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_PREPARING: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_ON_HOLD: {'Kitchen', 'Admin', 'Manager'},
        Order.STATUS_READY: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_SERVED: {'Waiter', 'Admin', 'Manager'},
        Order.STATUS_COMPLETED: {'Waiter', 'Admin', 'Manager', 'Customer'},
    },
    Order.STATUS_READY: {
        Order.STATUS_PLACED: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_PREPARING: {'Kitchen', 'Waiter', 'Admin', 'Manager'},
        Order.STATUS_SERVED: {'Waiter', 'Admin', 'Manager'},
        Order.STATUS_COMPLETED: {'Waiter', 'Admin', 'Manager', 'Customer'},
    },
    Order.STATUS_SERVED: {
        Order.STATUS_PLACED: {'Waiter', 'Admin', 'Manager'},
        Order.STATUS_PREPARING: {'Waiter', 'Admin', 'Manager'},
        Order.STATUS_READY: {'Waiter', 'Admin', 'Manager'},
        Order.STATUS_COMPLETED: {'Waiter', 'Admin', 'Manager', 'Customer'},
    },
    Order.STATUS_COMPLETED: {},
}


def resolve_actor_role(request, default_role='Customer'):
    header_role = request.headers.get('X-Portal-Role') or request.META.get('HTTP_X_PORTAL_ROLE')
    body_role = None
    if isinstance(request.data, dict):
        body_role = request.data.get('actorRole') or request.data.get('actorPortal')
    raw = (header_role or body_role or default_role).strip()
    mapping = {
        'customer': 'Customer',
        'reception': 'Reception',
        'receptionist': 'Reception',
        'waiter': 'Waiter',
        'kitchen': 'Kitchen',
        'admin': 'Admin',
        'manager': 'Manager',
        'admin/manager': 'Admin',
        'staff': 'Staff',
    }
    return mapping.get(raw.lower(), raw)


def ensure_restaurant_table(table_number):
    norm = normalize_table_code(table_number) or 'T01'
    table_obj, _ = RestaurantTable.objects.get_or_create(
        table_number=norm,
        defaults={
            'name': f'Table {norm}',
            'capacity': 4,
            'area': 'Main Dining',
            'dining_type': 'Indoor',
        },
    )
    return table_obj


def sync_table_qr_for_reservation(reservation, actor_role='System'):
    table_obj = ensure_restaurant_table(reservation.table_number)
    qr_code_val = f'{reservation.id}-QR-{reservation.table_number}'
    qr_obj, created = TableQR.objects.get_or_create(
        reservation=reservation,
        defaults={
            'table': table_obj,
            'table_number': reservation.table_number,
            'qr_code': qr_code_val,
            'is_active': False,
            'status': TableQR.STATUS_INACTIVE,
            'active_from': reservation.qr_active_from,
            'active_until': reservation.qr_active_until,
        },
    )
    prev_status = qr_obj.status
    qr_obj.table = table_obj
    qr_obj.table_number = reservation.table_number
    qr_obj.qr_code = qr_code_val
    qr_obj.active_from = reservation.qr_active_from
    qr_obj.active_until = reservation.qr_active_until

    if reservation.status in (Reservation.STATUS_CONFIRMED, Reservation.STATUS_CHECKED_IN, Reservation.STATUS_RESCHEDULED):
        qr_obj.is_active = True
        qr_obj.status = TableQR.STATUS_ACTIVE
    elif reservation.status == Reservation.STATUS_CANCELLED:
        qr_obj.is_active = False
        qr_obj.status = TableQR.STATUS_CANCELLED
    elif reservation.status == Reservation.STATUS_COMPLETED:
        qr_obj.is_active = False
        qr_obj.status = TableQR.STATUS_EXPIRED
    else:
        qr_obj.is_active = False
        qr_obj.status = TableQR.STATUS_INACTIVE

    qr_obj.save()

    if created or prev_status != qr_obj.status:
        StatusAuditLog.objects.create(
            entity_type=StatusAuditLog.ENTITY_QR,
            reservation=reservation,
            actor_role=actor_role,
            from_status=prev_status if not created else '',
            to_status=qr_obj.status,
            notes=f'QR {qr_obj.qr_code} for Table {qr_obj.table_number} set to {qr_obj.status}.',
        )
    return qr_obj


@api_view(['GET', 'POST'])
def validate_qr(request):
    data = request.data if request.method == 'POST' and isinstance(request.data, dict) else {}
    qr_code = (request.query_params.get('qr') or data.get('qrCode') or data.get('qr') or '').strip()
    table_param = (request.query_params.get('table') or data.get('table') or data.get('tableNumber') or '').strip()
    norm_table = normalize_table_code(table_param)

    if not qr_code and not norm_table:
        return Response(
            {'valid': False, 'error': 'Table number or QR code is required.', 'code': 'MISSING_QR_PARAMS'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    qr_obj = None
    if qr_code:
        qr_obj = TableQR.objects.select_related('reservation', 'table').filter(qr_code=qr_code).first()
        if not qr_obj and '-QR-' in qr_code:
            res_id_part = qr_code.split('-QR-', 1)[0].strip()
            res_obj = Reservation.objects.filter(id=res_id_part).first()
            if res_obj:
                qr_obj = sync_table_qr_for_reservation(res_obj)
    elif norm_table:
        qr_obj = (
            TableQR.objects.select_related('reservation', 'table')
            .filter(table_number=norm_table)
            .order_by('-is_active', '-updated_at')
            .first()
        )
        if not qr_obj:
            res_obj = (
                Reservation.objects.filter(table_number=norm_table)
                .exclude(status=Reservation.STATUS_CANCELLED)
                .order_by('-updated_at')
                .first()
            )
            if res_obj:
                qr_obj = sync_table_qr_for_reservation(res_obj)

    if not qr_obj:
        return Response(
            {'valid': False, 'error': 'No reservation QR found for this table.', 'code': 'QR_NOT_FOUND'},
            status=status.HTTP_404_NOT_FOUND,
        )

    if norm_table and qr_obj.table_number != norm_table:
        return Response(
            {
                'valid': False,
                'error': f'QR code does not match Table {norm_table}.',
                'code': 'WRONG_TABLE',
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if not qr_obj.is_active or qr_obj.status != TableQR.STATUS_ACTIVE:
        return Response(
            {
                'valid': False,
                'error': f'Table {qr_obj.table_number} QR is {qr_obj.status}. Staff must confirm the reservation first.',
                'code': 'QR_INACTIVE',
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    return Response({
        'valid': True,
        'tableNumber': qr_obj.table_number,
        'qrCode': qr_obj.qr_code,
        'reservationId': qr_obj.reservation_id,
        'bookingRef': qr_obj.reservation.booking_ref,
        'customerName': qr_obj.reservation.customer_name,
        'redirectUrl': f'/menu?qr=1&table={qr_obj.table_number}',
        'qr': TableQRSerializer(qr_obj).data,
    })


@api_view(['GET', 'POST'])
def orders_list_create(request):
    if request.method == 'GET':
        qs = Order.objects.select_related('customer', 'reservation').prefetch_related('order_items', 'audit_logs').all()
        table_param = request.query_params.get('table')
        status_param = request.query_params.get('status')
        session_param = request.query_params.get('sessionId')

        if table_param:
            qs = qs.filter(table_number=normalize_table_code(table_param))
        if status_param:
            qs = qs.filter(status__iexact=status_param.strip())
        if session_param:
            qs = qs.filter(session_id=session_param.strip())

        return Response({'orders': OrderSerializer(qs, many=True).data})

    # POST: Atomic order + items creation with idempotency protection
    actor_role = resolve_actor_role(request, default_role='Customer')
    if actor_role not in ALLOWED_ORDER_ROLES:
        return Response(
            {'error': f'Role "{actor_role}" is not permitted to place orders.', 'code': 'UNAUTHORIZED_ROLE'},
            status=status.HTTP_403_FORBIDDEN,
        )

    data = request.data or {}
    items = data.get('items') or []
    if not isinstance(items, list) or len(items) == 0:
        return Response(
            {'error': 'Order must include at least one item.', 'code': 'EMPTY_ORDER'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    idem_key = (
        request.headers.get('X-Idempotency-Key')
        or data.get('idempotencyKey')
        or ''
    ).strip() or None

    with transaction.atomic():
        if idem_key:
            existing = Order.objects.prefetch_related('order_items', 'audit_logs').filter(idempotency_key=idem_key).first()
            if existing:
                return Response(
                    {'order': OrderSerializer(existing).data, 'duplicate': True},
                    status=status.HTTP_200_OK,
                )

        table_num = normalize_table_code(data.get('tableNumber') or data.get('table') or 'T01')
        table_obj = ensure_restaurant_table(table_num)
        reservation_obj = None
        res_id = (data.get('reservationId') or data.get('bookingId') or '').strip()
        if res_id:
            reservation_obj = Reservation.objects.filter(Q(id=res_id) | Q(booking_ref=res_id)).first()

        customer_obj = None
        cust_name = str(
            data.get('customerName')
            or (reservation_obj.customer_name if reservation_obj else '')
            or data.get('placedBy')
            or 'Guest'
        ).strip()
        customer_email = str(data.get('customerEmail') or (reservation_obj.email if reservation_obj else '') or '').strip()
        customer_phone = str(data.get('customerPhone') or (reservation_obj.contact_number if reservation_obj else '') or '').strip()
        if reservation_obj and reservation_obj.customer_name:
            customer_obj, _ = Customer.objects.get_or_create(
                name=reservation_obj.customer_name,
                email=reservation_obj.email or '',
                defaults={'phone': reservation_obj.contact_number or ''},
            )
        elif cust_name and cust_name.lower() != 'guest':
            customer_obj, _ = Customer.objects.get_or_create(
                name=cust_name,
                email=customer_email,
                defaults={'phone': customer_phone},
            )

        order_id = str(data.get('id') or f'ORD-{random.randint(100, 999)}-{int(time.time()) % 10000}')
        while Order.objects.filter(id=order_id).exists():
            order_id = f'ORD-{random.randint(100, 999)}-{int(time.time()) % 10000}'

        kot_id = str(data.get('kotId') or f'KOT-{random.randint(100, 999)}')

        total_amount = Decimal('0.00')
        normalized_items = []
        for it in items:
            qty = max(1, int(it.get('qty') or 1))
            unit_price = Decimal(str(it.get('price') or 0))
            line_total = (unit_price * qty).quantize(Decimal('0.01'))
            total_amount += line_total
            normalized_items.append({
                'dish_name': str(it.get('name') or 'Dish'),
                'category': str(it.get('category') or ''),
                'qty': qty,
                'unit_price': unit_price,
                'line_total': line_total,
                'veg': bool(it.get('veg', True)),
                'customization': str(it.get('customization') or ''),
                'notes': str(it.get('notes') or ''),
            })

        order = Order.objects.create(
            id=order_id,
            kot_id=kot_id,
            session_id=str(data.get('sessionId') or ''),
            reservation=reservation_obj,
            table=table_obj,
            customer=customer_obj,
            table_number=table_num,
            waiter_name=str(data.get('waiter') or 'Julian Vance'),
            placed_by=str(data.get('placedBy') or cust_name),
            priority=str(data.get('priority') or 'Normal')[:24],
            station=str(data.get('station') or 'Main Course')[:120],
            order_customization=str(data.get('orderCustomization') or data.get('customization') or ''),
            status=Order.STATUS_PLACED,
            payment_status=Order.PAYMENT_PENDING,
            total_amount=total_amount,
            customer_note=str(data.get('customerNote') or data.get('notes') or ''),
            idempotency_key=idem_key,
        )

        OrderItem.objects.bulk_create([
            OrderItem(order=order, **item_data) for item_data in normalized_items
        ])

        StatusAuditLog.objects.create(
            entity_type=StatusAuditLog.ENTITY_ORDER,
            order=order,
            reservation=reservation_obj,
            actor_role=actor_role,
            actor_name=str(data.get('placedBy') or cust_name),
            from_status='',
            to_status=Order.STATUS_PLACED,
            notes=f'Order {order.id} placed for Table {table_num} ({len(normalized_items)} items).',
        )

        return Response({'order': OrderSerializer(order).data}, status=status.HTTP_201_CREATED)


@api_view(['PUT', 'PATCH'])
def order_update(request, pk):
    actor_role = resolve_actor_role(request, default_role='')
    if actor_role not in ALLOWED_ORDER_EDIT_ROLES:
        return Response(
            {'error': f'Role "{actor_role or "Unknown"}" is not permitted to edit an order.', 'code': 'UNAUTHORIZED_ROLE'},
            status=status.HTTP_403_FORBIDDEN,
        )

    data = request.data or {}
    items = data.get('items')
    if not isinstance(items, list) or not items:
        return Response({'error': 'Order must include at least one item.', 'code': 'EMPTY_ORDER'}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        try:
            order = Order.objects.select_for_update().get(pk=pk)
        except Order.DoesNotExist:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        if order.status == Order.STATUS_COMPLETED:
            return Response(
                {'error': 'This customer order is already completed and can no longer be edited.', 'code': 'ORDER_ALREADY_COMPLETED'},
                status=status.HTTP_409_CONFLICT,
            )

        requested_table = normalize_table_code(data.get('tableNumber') or order.table_number)
        if requested_table != order.table_number:
            return Response({'error': 'An existing customer order cannot be moved to another table.', 'code': 'ORDER_TABLE_MISMATCH'}, status=status.HTTP_400_BAD_REQUEST)

        customer_name = str(
            data.get('customerName')
            or (order.reservation.customer_name if order.reservation_id else '')
            or (order.customer.name if order.customer_id else '')
        ).strip()
        customer_email = str(
            data.get('customerEmail')
            or (order.reservation.email if order.reservation_id else '')
            or (order.customer.email if order.customer_id else '')
        ).strip()
        customer_phone = str(
            data.get('customerPhone')
            or (order.reservation.contact_number if order.reservation_id else '')
            or (order.customer.phone if order.customer_id else '')
        ).strip()
        if customer_name and customer_name.lower() != 'guest':
            order.customer, _ = Customer.objects.get_or_create(
                name=customer_name,
                email=customer_email,
                defaults={'phone': customer_phone},
            )

        normalized_items = []
        total_amount = Decimal('0.00')
        for item in items:
            qty = max(1, int(item.get('qty') or 1))
            unit_price = Decimal(str(item.get('price') or 0))
            line_total = (unit_price * qty).quantize(Decimal('0.01'))
            item_status = str(item.get('status') or OrderItem.STATUS_ACTIVE)
            item_cancel_reason = str(item.get('cancelReason') or item.get('cancel_reason') or '').strip()
            if item_status != OrderItem.STATUS_CANCELLED:
                total_amount += line_total
            normalized_items.append({
                'dish_name': str(item.get('name') or 'Dish'),
                'category': str(item.get('category') or ''),
                'qty': qty,
                'unit_price': unit_price,
                'line_total': line_total,
                'veg': bool(item.get('veg', True)),
                'customization': str(item.get('customization') or ''),
                'notes': str(item.get('notes') or ''),
                'status': item_status,
                'cancel_reason': item_cancel_reason,
            })

        if 'customerNote' in data:
            order.customer_note = str(data.get('customerNote') or '')
        order.priority = str(data.get('priority') or order.priority)[:24]
        order.station = str(data.get('station') or order.station)[:120]
        if 'orderCustomization' in data:
            order.order_customization = str(data.get('orderCustomization') or '')
        order.waiter_name = str(data.get('waiter') or order.waiter_name)
        order.total_amount = total_amount
        order.save(update_fields=[
            'customer', 'customer_note', 'priority', 'station', 'order_customization',
            'waiter_name', 'total_amount', 'updated_at',
        ])
        order.order_items.all().delete()
        OrderItem.objects.bulk_create([OrderItem(order=order, **item_data) for item_data in normalized_items])

        StatusAuditLog.objects.create(
            entity_type=StatusAuditLog.ENTITY_ORDER,
            order=order,
            reservation=order.reservation,
            actor_role=actor_role,
            actor_name=str(data.get('waiter') or actor_role),
            from_status=order.status,
            to_status=order.status,
            notes=f'Order {order.id} updated by {actor_role} for Table {order.table_number}.',
        )
        return Response({'order': OrderSerializer(order).data})


@api_view(['POST'])
def order_cancel_item(request, pk, item_id):
    actor_role = resolve_actor_role(request, default_role='Kitchen')
    if actor_role not in {'Kitchen', 'Admin', 'Manager'}:
        return Response(
            {
                'error': f'{actor_role} is not allowed to cancel individual dishes.',
                'code': 'UNAUTHORIZED_ROLE',
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    reason = str((request.data or {}).get('reason') or '').strip()
    if not reason:
        return Response(
            {'error': 'Cancellation reason is required.', 'code': 'REASON_REQUIRED'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        order = Order.objects.select_for_update().filter(id=pk).first()
        if not order:
            return Response({'error': 'Order not found.', 'code': 'ORDER_NOT_FOUND'}, status=status.HTTP_404_NOT_FOUND)

        item = order.order_items.select_for_update().filter(id=item_id).first()
        if not item:
            return Response({'error': 'Dish not found in this order.', 'code': 'ITEM_NOT_FOUND'}, status=status.HTTP_404_NOT_FOUND)

        item.status = OrderItem.STATUS_CANCELLED
        item.cancel_reason = reason
        item.save(update_fields=['status', 'cancel_reason', 'updated_at'])

        active_total = sum(
            (Decimal(str(it.line_total or 0)) for it in order.order_items.exclude(status=OrderItem.STATUS_CANCELLED)),
            Decimal('0.00'),
        ).quantize(Decimal('0.01'))
        order.total_amount = active_total
        order.save(update_fields=['total_amount', 'updated_at'])

        StatusAuditLog.objects.create(
            entity_type=StatusAuditLog.ENTITY_ORDER,
            order=order,
            reservation=order.reservation,
            actor_role=actor_role,
            actor_name=actor_role,
            from_status=order.status,
            to_status=order.status,
            notes=f'Dish "{item.dish_name}" cancelled by {actor_role}. Reason: {reason}',
        )

    return Response({'order': OrderSerializer(order).data})


@api_view(['GET', 'POST', 'PATCH'])
def order_update_status(request, pk):
    if request.method == 'GET':
        order = Order.objects.prefetch_related('order_items', 'audit_logs').filter(pk=pk).first()
        if not order:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({'order': OrderSerializer(order).data})

    data = request.data or {}
    target_status = str(data.get('status') or '').strip()
    actor_role = resolve_actor_role(request, default_role='')
    actor_name = str(data.get('actorName') or actor_role)

    if not target_status:
        return Response({'error': 'Target status is required.'}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        try:
            order = Order.objects.select_for_update().get(pk=pk)
        except Order.DoesNotExist:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        allowed_targets = ORDER_TRANSITIONS.get(order.status, {})
        if target_status not in allowed_targets:
            return Response(
                {
                    'error': f'Invalid status transition from "{order.status}" to "{target_status}".',
                    'code': 'INVALID_STATUS_TRANSITION',
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        allowed_roles = allowed_targets[target_status]
        if actor_role not in allowed_roles:
            return Response(
                {
                    'error': f'Role "{actor_role or "Unknown"}" is not authorized to change order status to "{target_status}". Allowed: {", ".join(sorted(allowed_roles))}.',
                    'code': 'UNAUTHORIZED_ROLE',
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        prev_status = order.status
        order.status = target_status
        update_fields = ['status', 'updated_at']
        if target_status == Order.STATUS_COMPLETED and actor_role != 'Customer':
            order.payment_status = Order.PAYMENT_PAID
            update_fields.append('payment_status')
        order.save(update_fields=update_fields)

        if target_status == Order.STATUS_COMPLETED:
            linked_res = order.reservation
            if not linked_res and order.table_number:
                linked_res = (
                    Reservation.objects.select_for_update()
                    .filter(table_number=order.table_number)
                    .exclude(status__in=[Reservation.STATUS_CANCELLED, Reservation.STATUS_COMPLETED])
                    .order_by('-created_at')
                    .first()
                )
            if linked_res:
                prev_res_status = linked_res.status
                linked_res.status = Reservation.STATUS_COMPLETED
                res_update_fields = ['status', 'updated_at']
                if actor_role != 'Customer':
                    linked_res.payment_status = 'Paid'
                    res_update_fields.append('payment_status')
                linked_res.save(update_fields=res_update_fields)
                sync_table_qr_for_reservation(linked_res, actor_role=actor_role)
                StatusAuditLog.objects.create(
                    entity_type=StatusAuditLog.ENTITY_RESERVATION,
                    reservation=linked_res,
                    order=order,
                    actor_role=actor_role,
                    actor_name=actor_name,
                    from_status=prev_res_status,
                    to_status=Reservation.STATUS_COMPLETED,
                    notes=f'Reservation {linked_res.id} marked Completed & Paid on order {order.id} completion.',
                )

            if actor_role != 'Customer':
                existing_paid = Payment.objects.filter(order=order, status=Payment.STATUS_PAID).first()
                if existing_paid:
                    if actor_role == 'Waiter' and existing_paid.method in ('', 'Card / Waiter Settled', 'Card'):
                        existing_paid.method = 'Cash'
                        existing_paid.save(update_fields=['method'])
                else:
                    pending_pay = Payment.objects.filter(order=order).first()
                    if pending_pay:
                        pending_pay.status = Payment.STATUS_PAID
                        if actor_role == 'Waiter' or not pending_pay.method:
                            pending_pay.method = 'Cash'
                        pending_pay.save(update_fields=['status', 'method'])
                    else:
                        Payment.objects.create(
                            id=f'PAY-{str(order.id)[:36]}-{int(time.time() * 1000)}',
                            order=order,
                            reservation=linked_res,
                            customer=order.customer,
                            table_number=order.table_number,
                            amount=order.total_amount,
                            method='Cash',
                            status=Payment.STATUS_PAID,
                            transaction_id=f'TXN-{str(order.id)[:40]}-{int(time.time() * 1000)}',
                        )

        StatusAuditLog.objects.create(
            entity_type=StatusAuditLog.ENTITY_ORDER,
            order=order,
            reservation=order.reservation,
            actor_role=actor_role,
            actor_name=actor_name,
            from_status=prev_status,
            to_status=target_status,
            notes=str(data.get('notes') or f'{actor_role} updated order {order.id} from {prev_status} to {target_status}.'),
        )

        return Response({'order': OrderSerializer(order).data})


@api_view(['POST', 'PATCH'])
def order_update_note(request, pk):
    data = request.data or {}
    note_text = str(data.get('customerNote') or data.get('note') or '').strip()
    table_num = normalize_table_code(data.get('tableNumber') or data.get('tableNo') or '')
    reservation_id = str(data.get('reservationId') or '').strip()

    if not note_text:
        return Response({'error': 'Note text is required.'}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        qs = Order.objects.select_for_update().none()
        if pk and pk != 'by-table':
            qs = Order.objects.select_for_update().filter(pk=pk)
        if not qs.exists() and reservation_id:
            qs = Order.objects.select_for_update().filter(reservation_id=reservation_id)
        if not qs.exists() and table_num:
            qs = Order.objects.select_for_update().filter(table_number=table_num).exclude(status=Order.STATUS_COMPLETED)

        orders_list = list(qs)
        if not orders_list:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        for ord_obj in orders_list:
            ord_obj.customer_note = note_text
            ord_obj.save(update_fields=['customer_note', 'updated_at'])

        return Response({'orders': OrderSerializer(orders_list, many=True).data, 'customerNote': note_text})


@api_view(['GET', 'POST'])
def payments_list_create(request):
    if request.method == 'GET':
        qs = Payment.objects.all()
        table_param = request.query_params.get('table')
        order_param = request.query_params.get('orderId')
        if table_param:
            qs = qs.filter(table_number=normalize_table_code(table_param))
        if order_param:
            qs = qs.filter(order_id=order_param.strip())
        return Response({'payments': PaymentSerializer(qs, many=True).data})

    actor_role = resolve_actor_role(request, default_role='Customer')
    if actor_role not in ALLOWED_PAYMENT_ROLES:
        return Response(
            {'error': f'Role "{actor_role}" is not permitted to submit payments.', 'code': 'UNAUTHORIZED_ROLE'},
            status=status.HTTP_403_FORBIDDEN,
        )

    data = request.data or {}
    idem_key = (
        request.headers.get('X-Idempotency-Key')
        or data.get('idempotencyKey')
        or ''
    ).strip() or None
    txn_id = str(data.get('transactionId') or f'PAY-{int(time.time() * 1000)}').strip()

    with transaction.atomic():
        if idem_key and Payment.objects.filter(idempotency_key=idem_key).exists():
            return Response(
                {'error': 'Duplicate payment request rejected.', 'code': 'DUPLICATE_PAYMENT'},
                status=status.HTTP_409_CONFLICT,
            )
        if Payment.objects.filter(transaction_id=txn_id).exists():
            return Response(
                {'error': 'Duplicate payment transaction ID.', 'code': 'DUPLICATE_PAYMENT'},
                status=status.HTTP_409_CONFLICT,
            )

        order_obj = None
        order_id = (data.get('orderId') or '').strip()
        if order_id:
            order_obj = Order.objects.select_for_update().filter(id=order_id).first()
            if order_obj and order_obj.payment_status == Order.PAYMENT_PAID:
                return Response(
                    {'error': f'Order {order_id} is already paid.', 'code': 'DUPLICATE_PAYMENT'},
                    status=status.HTTP_409_CONFLICT,
                )

        reservation_obj = None
        res_id = (data.get('bookingId') or data.get('reservationId') or '').strip()
        if res_id:
            reservation_obj = Reservation.objects.select_for_update().filter(id=res_id).first()

        table_num = normalize_table_code(
            data.get('tableNumber')
            or (order_obj.table_number if order_obj else None)
            or (reservation_obj.table_number if reservation_obj else None)
            or 'T01'
        )
        amount_val = Decimal(str(data.get('amount') if data.get('amount') is not None else (order_obj.total_amount if order_obj else 0)))
        pay_status = str(data.get('status') or Payment.STATUS_PAID)
        if pay_status not in (Payment.STATUS_PENDING, Payment.STATUS_PAID, Payment.STATUS_FAILED):
            return Response({'error': 'Invalid payment status.'}, status=status.HTTP_400_BAD_REQUEST)

        payment = Payment.objects.create(
            id=f'PAYREC-{int(time.time() * 1000)}',
            order=order_obj,
            reservation=reservation_obj,
            customer=order_obj.customer if order_obj else None,
            table_number=table_num,
            amount=amount_val,
            method=str(data.get('method') or data.get('paymentMethod') or 'Card'),
            status=pay_status,
            transaction_id=txn_id,
            gateway_reference=str(data.get('gatewayReference') or data.get('razorpayOrderId') or ''),
            idempotency_key=idem_key,
        )

        if pay_status == Payment.STATUS_PAID:
            if order_obj:
                order_obj.payment_status = Order.PAYMENT_PAID
                order_obj.status = Order.STATUS_COMPLETED
                order_obj.save(update_fields=['payment_status', 'status', 'updated_at'])
            elif table_num:
                Order.objects.filter(table_number=table_num, payment_status=Order.PAYMENT_PENDING).update(
                    payment_status=Order.PAYMENT_PAID,
                    updated_at=timezone.now(),
                )
            if reservation_obj:
                reservation_obj.payment_status = Reservation.PAYMENT_PAID
                reservation_obj.save(update_fields=['payment_status', 'updated_at'])

        StatusAuditLog.objects.create(
            entity_type=StatusAuditLog.ENTITY_PAYMENT,
            order=order_obj,
            payment=payment,
            reservation=reservation_obj,
            actor_role=actor_role,
            actor_name=str(data.get('customerName') or actor_role),
            from_status=Payment.STATUS_PENDING,
            to_status=pay_status,
            notes=f'Payment {txn_id} (₹{amount_val}) marked {pay_status}.',
        )

        return Response({'payment': PaymentSerializer(payment).data}, status=status.HTTP_201_CREATED)

