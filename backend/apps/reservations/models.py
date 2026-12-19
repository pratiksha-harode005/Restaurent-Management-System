from django.db import models
from .utils import (
    compute_qr_schedule,
    normalize_date_str,
    normalize_table_code,
    parse_time_to_minutes,
)


class Reservation(models.Model):
    STATUS_PENDING = 'Pending'
    STATUS_CONFIRMED = 'Confirmed'
    STATUS_RESCHEDULED = 'Rescheduled'
    STATUS_CHECKED_IN = 'Checked-In'
    STATUS_COMPLETED = 'Completed'
    STATUS_CANCELLED = 'Cancelled'

    STATUS_CHOICES = [
        (STATUS_PENDING, 'Pending'),
        (STATUS_CONFIRMED, 'Confirmed'),
        (STATUS_RESCHEDULED, 'Rescheduled'),
        (STATUS_CHECKED_IN, 'Checked-In'),
        (STATUS_COMPLETED, 'Completed'),
        (STATUS_CANCELLED, 'Cancelled'),
    ]

    PAYMENT_PENDING = 'Pending'
    PAYMENT_PAID = 'Paid'
    PAYMENT_REFUNDED = 'Refunded'
    PAYMENT_FAILED = 'Failed'

    PAYMENT_STATUS_CHOICES = [
        (PAYMENT_PENDING, 'Pending'),
        (PAYMENT_PAID, 'Paid'),
        (PAYMENT_REFUNDED, 'Refunded'),
        (PAYMENT_FAILED, 'Failed'),
    ]

    QR_SCHEDULED = 'Scheduled'
    QR_ACTIVE = 'Active'
    QR_CANCELLED = 'Cancelled'
    QR_EXPIRED = 'Expired'

    QR_STATUS_CHOICES = [
        (QR_SCHEDULED, 'Scheduled'),
        (QR_ACTIVE, 'Active'),
        (QR_CANCELLED, 'Cancelled'),
        (QR_EXPIRED, 'Expired'),
    ]

    id = models.CharField(max_length=64, primary_key=True)
    booking_ref = models.CharField(max_length=64, db_index=True)
    user_id = models.CharField(max_length=128, blank=True, default='', db_index=True)
    customer_name = models.CharField(max_length=150)
    email = models.EmailField(blank=True, default='', db_index=True)
    contact_number = models.CharField(max_length=40, blank=True, default='')

    experience = models.CharField(max_length=120, default='Dinner Service')
    service = models.CharField(max_length=120, default='Dinner Service')

    reservation_date = models.CharField(max_length=64)
    normalized_date = models.CharField(max_length=16, db_index=True)
    reservation_time = models.CharField(max_length=32)
    slot_minutes = models.IntegerField(default=1170, db_index=True)
    duration_minutes = models.PositiveBigIntegerField(default=120)

    dining_preference = models.CharField(max_length=80, default='Main Dining')
    dining_area = models.CharField(max_length=120, default='Main Dining')
    table_number = models.CharField(max_length=32, db_index=True)
    seats = models.JSONField(default=list, blank=True)
    guests_count = models.IntegerField(default=2)
    guests_label = models.CharField(max_length=64, default='2 People')
    special_requests = models.TextField(blank=True, default='')

    payment_method = models.CharField(max_length=80, blank=True, default='Card')
    payment_status = models.CharField(
        max_length=32,
        choices=PAYMENT_STATUS_CHOICES,
        default=PAYMENT_PENDING,
        db_index=True,
    )
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    booking_deposit_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    razorpay_payment_id = models.CharField(max_length=128, blank=True, default='')
    razorpay_order_id = models.CharField(max_length=128, blank=True, default='')

    status = models.CharField(
        max_length=32,
        choices=STATUS_CHOICES,
        default=STATUS_CONFIRMED,
        db_index=True,
    )
    qr_status = models.CharField(
        max_length=32,
        choices=QR_STATUS_CHOICES,
        default=QR_SCHEDULED,
        db_index=True,
    )
    qr_active_from = models.DateTimeField(null=True, blank=True)
    qr_active_until = models.DateTimeField(null=True, blank=True)

    created_by_portal = models.CharField(max_length=32, default='Customer')
    cancel_reason = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'django_reservations'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['normalized_date', 'table_number', 'status']),
        ]

    def sync_derived_fields(self):
        self.table_number = normalize_table_code(self.table_number) or 'T01'
        self.normalized_date = normalize_date_str(self.reservation_date)
        self.slot_minutes = parse_time_to_minutes(self.reservation_time)
        start_dt, end_dt = compute_qr_schedule(
            self.reservation_date,
            self.reservation_time,
            self.duration_minutes,
        )
        self.qr_active_from = start_dt
        self.qr_active_until = end_dt

        if self.status == self.STATUS_CANCELLED:
            self.qr_status = self.QR_CANCELLED
        elif self.status == self.STATUS_COMPLETED:
            self.qr_status = self.QR_EXPIRED
        elif self.status in (self.STATUS_CONFIRMED, self.STATUS_RESCHEDULED, self.STATUS_CHECKED_IN):
            self.qr_status = self.QR_ACTIVE
        else:
            self.qr_status = self.QR_SCHEDULED

    def save(self, *args, **kwargs):
        self.sync_derived_fields()
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.booking_ref} ({self.customer_name} - {self.table_number} @ {self.reservation_date} {self.reservation_time})'


class ReservationHistory(models.Model):
    reservation = models.ForeignKey(
        Reservation,
        on_delete=models.CASCADE,
        related_name='history_entries',
    )
    action = models.CharField(max_length=64)
    actor_portal = models.CharField(max_length=32, default='System')
    previous_date = models.CharField(max_length=64, blank=True, default='')
    previous_time = models.CharField(max_length=32, blank=True, default='')
    previous_table = models.CharField(max_length=32, blank=True, default='')
    new_date = models.CharField(max_length=64, blank=True, default='')
    new_time = models.CharField(max_length=32, blank=True, default='')
    new_table = models.CharField(max_length=32, blank=True, default='')
    previous_status = models.CharField(max_length=32, blank=True, default='')
    new_status = models.CharField(max_length=32, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'django_reservation_history'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.reservation_id} - {self.action} ({self.actor_portal})'

