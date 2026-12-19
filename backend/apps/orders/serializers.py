from rest_framework import serializers
from .models import Customer, Order, OrderItem, Payment, RestaurantTable, StatusAuditLog, TableQR


class OrderItemSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='dish_name')
    price = serializers.DecimalField(source='unit_price', max_digits=10, decimal_places=2)
    lineTotal = serializers.DecimalField(source='line_total', max_digits=10, decimal_places=2)
    cancelReason = serializers.CharField(source='cancel_reason', required=False, allow_blank=True)

    class Meta:
        model = OrderItem
        fields = [
            'id',
            'name',
            'category',
            'qty',
            'price',
            'lineTotal',
            'veg',
            'customization',
            'notes',
            'status',
            'cancelReason',
        ]


class StatusAuditLogSerializer(serializers.ModelSerializer):
    entityType = serializers.CharField(source='entity_type')
    actorRole = serializers.CharField(source='actor_role')
    actorName = serializers.CharField(source='actor_name')
    fromStatus = serializers.CharField(source='from_status')
    toStatus = serializers.CharField(source='to_status')
    createdAt = serializers.DateTimeField(source='created_at')

    class Meta:
        model = StatusAuditLog
        fields = [
            'id',
            'entityType',
            'actorRole',
            'actorName',
            'fromStatus',
            'toStatus',
            'notes',
            'createdAt',
        ]


class OrderSerializer(serializers.ModelSerializer):
    kotId = serializers.CharField(source='kot_id')
    sessionId = serializers.CharField(source='session_id')
    reservationId = serializers.CharField(source='reservation_id', allow_null=True)
    tableNumber = serializers.CharField(source='table_number')
    waiter = serializers.CharField(source='waiter_name')
    placedBy = serializers.CharField(source='placed_by')
    customerName = serializers.SerializerMethodField()
    priority = serializers.CharField()
    station = serializers.CharField()
    orderCustomization = serializers.CharField(source='order_customization')
    paymentStatus = serializers.CharField(source='payment_status')
    totalAmount = serializers.DecimalField(source='total_amount', max_digits=10, decimal_places=2)
    customerNote = serializers.CharField(source='customer_note', required=False, allow_blank=True)
    items = OrderItemSerializer(source='order_items', many=True, read_only=True)
    auditLogs = StatusAuditLogSerializer(source='audit_logs', many=True, read_only=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id',
            'kotId',
            'sessionId',
            'reservationId',
            'tableNumber',
            'waiter',
            'placedBy',
            'customerName',
            'priority',
            'station',
            'orderCustomization',
            'status',
            'paymentStatus',
            'totalAmount',
            'customerNote',
            'items',
            'auditLogs',
            'createdAt',
            'updatedAt',
        ]

    def get_customerName(self, obj):
        if obj.customer_id and obj.customer:
            return obj.customer.name
        if obj.reservation_id and obj.reservation:
            return obj.reservation.customer_name
        return ''


class PaymentSerializer(serializers.ModelSerializer):
    orderId = serializers.CharField(source='order_id', allow_null=True)
    reservationId = serializers.CharField(source='reservation_id', allow_null=True)
    tableNumber = serializers.CharField(source='table_number')
    transactionId = serializers.CharField(source='transaction_id')
    gatewayReference = serializers.CharField(source='gateway_reference')
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id',
            'orderId',
            'reservationId',
            'tableNumber',
            'amount',
            'method',
            'status',
            'transactionId',
            'gatewayReference',
            'createdAt',
            'updatedAt',
        ]


class TableQRSerializer(serializers.ModelSerializer):
    reservationId = serializers.CharField(source='reservation_id')
    tableNumber = serializers.CharField(source='table_number')
    qrCode = serializers.CharField(source='qr_code')
    isActive = serializers.BooleanField(source='is_active')
    activeFrom = serializers.DateTimeField(source='active_from')
    activeUntil = serializers.DateTimeField(source='active_until')

    class Meta:
        model = TableQR
        fields = [
            'id',
            'reservationId',
            'tableNumber',
            'qrCode',
            'isActive',
            'status',
            'activeFrom',
            'activeUntil',
        ]

