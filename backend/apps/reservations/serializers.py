from rest_framework import serializers
from .models import Reservation, ReservationHistory


class ReservationHistorySerializer(serializers.ModelSerializer):
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    actorPortal = serializers.CharField(source='actor_portal', read_only=True)
    previousDate = serializers.CharField(source='previous_date', read_only=True)
    previousTime = serializers.CharField(source='previous_time', read_only=True)
    previousTable = serializers.CharField(source='previous_table', read_only=True)
    newDate = serializers.CharField(source='new_date', read_only=True)
    newTime = serializers.CharField(source='new_time', read_only=True)
    newTable = serializers.CharField(source='new_table', read_only=True)
    previousStatus = serializers.CharField(source='previous_status', read_only=True)
    newStatus = serializers.CharField(source='new_status', read_only=True)

    class Meta:
        model = ReservationHistory
        fields = [
            'id',
            'action',
            'actorPortal',
            'previousDate',
            'previousTime',
            'previousTable',
            'newDate',
            'newTime',
            'newTable',
            'previousStatus',
            'newStatus',
            'notes',
            'createdAt',
        ]


class ReservationSerializer(serializers.ModelSerializer):
    bookingRef = serializers.CharField(source='booking_ref')
    userId = serializers.CharField(source='user_id', required=False, allow_blank=True)
    customerName = serializers.CharField(source='customer_name')
    contactNumber = serializers.CharField(source='contact_number', required=False, allow_blank=True)
    date = serializers.CharField(source='reservation_date')
    normalizedDate = serializers.CharField(source='normalized_date', read_only=True)
    time = serializers.CharField(source='reservation_time')
    slotMinutes = serializers.IntegerField(source='slot_minutes', read_only=True)
    durationMinutes = serializers.IntegerField(source='duration_minutes', required=False, min_value=15)
    diningPreference = serializers.CharField(source='dining_preference', required=False, allow_blank=True)
    diningArea = serializers.CharField(source='dining_area', required=False, allow_blank=True)
    table = serializers.CharField(source='table_number')
    tableNo = serializers.CharField(source='table_number', read_only=True)
    guestsCount = serializers.IntegerField(source='guests_count', required=False)
    guests = serializers.CharField(source='guests_label', required=False, allow_blank=True)
    specialRequests = serializers.CharField(source='special_requests', required=False, allow_blank=True)
    paymentMethod = serializers.CharField(source='payment_method', required=False, allow_blank=True)
    paymentStatus = serializers.CharField(source='payment_status', required=False)
    paidAmount = serializers.DecimalField(
        source='amount_paid', max_digits=10, decimal_places=2, required=False
    )
    amountPaid = serializers.SerializerMethodField()
    bookingDepositAmount = serializers.DecimalField(
        source='booking_deposit_amount', max_digits=10, decimal_places=2, required=False
    )
    razorpayPaymentId = serializers.CharField(
        source='razorpay_payment_id', required=False, allow_blank=True
    )
    razorpayOrderId = serializers.CharField(
        source='razorpay_order_id', required=False, allow_blank=True
    )
    qrStatus = serializers.CharField(source='qr_status', read_only=True)
    qrActiveFrom = serializers.DateTimeField(source='qr_active_from', read_only=True)
    qrActiveUntil = serializers.DateTimeField(source='qr_active_until', read_only=True)
    createdByPortal = serializers.CharField(source='created_by_portal', required=False)
    cancelReason = serializers.CharField(source='cancel_reason', required=False, allow_blank=True)
    createdAt = serializers.DateTimeField(source='created_at', read_only=True)
    updatedAt = serializers.DateTimeField(source='updated_at', read_only=True)
    history = ReservationHistorySerializer(source='history_entries', many=True, read_only=True)

    class Meta:
        model = Reservation
        fields = [
            'id',
            'bookingRef',
            'userId',
            'customerName',
            'email',
            'contactNumber',
            'experience',
            'service',
            'date',
            'normalizedDate',
            'time',
            'slotMinutes',
            'durationMinutes',
            'diningPreference',
            'diningArea',
            'table',
            'tableNo',
            'seats',
            'guestsCount',
            'guests',
            'specialRequests',
            'paymentMethod',
            'paymentStatus',
            'paidAmount',
            'amountPaid',
            'bookingDepositAmount',
            'razorpayPaymentId',
            'razorpayOrderId',
            'status',
            'qrStatus',
            'qrActiveFrom',
            'qrActiveUntil',
            'createdByPortal',
            'cancelReason',
            'createdAt',
            'updatedAt',
            'history',
        ]

    def get_amountPaid(self, obj):
        return f'₹{int(float(obj.amount_paid or 0))}'

