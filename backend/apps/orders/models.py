from django.db import models
from apps.reservations.models import Reservation


class Customer(models.Model):
    name = models.CharField(max_length=150)
    email = models.EmailField(blank=True, default='', db_index=True)
    phone = models.CharField(max_length=40, blank=True, default='', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'django_customers'

    def __str__(self):
        return f'{self.name} ({self.email or self.phone})'


class RestaurantTable(models.Model):
    table_number = models.CharField(max_length=16, unique=True, db_index=True)
    name = models.CharField(max_length=80)
    capacity = models.IntegerField(default=4)
    area = models.CharField(max_length=120, default='Main Dining')
    dining_type = models.CharField(max_length=64, default='Indoor')
    status = models.CharField(max_length=32, default='Available')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'django_tables'
        ordering = ['table_number']

    def __str__(self):
        return f'{self.table_number} ({self.capacity}-Seater)'


class TableQR(models.Model):
    STATUS_INACTIVE = 'Inactive'
    STATUS_ACTIVE = 'Active'
    STATUS_CANCELLED = 'Cancelled'
    STATUS_EXPIRED = 'Expired'

    STATUS_CHOICES = [
        (STATUS_INACTIVE, 'Inactive'),
        (STATUS_ACTIVE, 'Active'),
        (STATUS_CANCELLED, 'Cancelled'),
        (STATUS_EXPIRED, 'Expired'),
    ]

    reservation = models.OneToOneField(
        Reservation,
        on_delete=models.CASCADE,
        related_name='table_qr',
    )
    table = models.ForeignKey(
        RestaurantTable,
        on_delete=models.CASCADE,
        related_name='qr_codes',
    )
    table_number = models.CharField(max_length=16, db_index=True)
    qr_code = models.CharField(max_length=128, unique=True, db_index=True)
    is_active = models.BooleanField(default=False, db_index=True)
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default=STATUS_INACTIVE)
    active_from = models.DateTimeField(null=True, blank=True)
    active_until = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'django_table_qrs'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.qr_code} ({self.table_number} - {self.status})'


class Order(models.Model):
    STATUS_PLACED = 'Placed'
    STATUS_PREPARING = 'Preparing'
    STATUS_ON_HOLD = 'On Hold'
    STATUS_DELAYED = 'Delayed'
    STATUS_READY = 'Ready'
    STATUS_SERVED = 'Served'
    STATUS_COMPLETED = 'Completed'

    STATUS_CHOICES = [
        (STATUS_PLACED, 'Placed'),
        (STATUS_PREPARING, 'Preparing'),
        (STATUS_ON_HOLD, 'On Hold'),
        (STATUS_DELAYED, 'Delayed'),
        (STATUS_READY, 'Ready'),
        (STATUS_SERVED, 'Served'),
        (STATUS_COMPLETED, 'Completed'),
    ]

    PAYMENT_PENDING = 'Pending'
    PAYMENT_PAID = 'Paid'
    PAYMENT_FAILED = 'Failed'

    PAYMENT_STATUS_CHOICES = [
        (PAYMENT_PENDING, 'Pending'),
        (PAYMENT_PAID, 'Paid'),
        (PAYMENT_FAILED, 'Failed'),
    ]

    id = models.CharField(max_length=64, primary_key=True)
    kot_id = models.CharField(max_length=64, blank=True, default='')
    session_id = models.CharField(max_length=64, blank=True, default='', db_index=True)
    reservation = models.ForeignKey(
        Reservation,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='orders',
    )
    table = models.ForeignKey(
        RestaurantTable,
        on_delete=models.PROTECT,
        related_name='orders',
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='orders',
    )
    table_number = models.CharField(max_length=16, db_index=True)
    waiter_name = models.CharField(max_length=120, default='Julian Vance')
    placed_by = models.CharField(max_length=120, default='Customer')
    priority = models.CharField(max_length=24, default='Normal')
    station = models.CharField(max_length=120, default='Main Course')
    order_customization = models.TextField(blank=True, default='')
    status = models.CharField(
        max_length=32,
        choices=STATUS_CHOICES,
        default=STATUS_PLACED,
        db_index=True,
    )
    payment_status = models.CharField(
        max_length=32,
        choices=PAYMENT_STATUS_CHOICES,
        default=PAYMENT_PENDING,
        db_index=True,
    )
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    customer_note = models.TextField(blank=True, default='')
    idempotency_key = models.CharField(max_length=128, unique=True, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'django_orders'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.id} ({self.table_number} - {self.status})'


class OrderItem(models.Model):
    STATUS_ACTIVE = 'Active'
    STATUS_CANCELLED = 'Cancelled'

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='order_items',
    )
    dish_name = models.CharField(max_length=200)
    category = models.CharField(max_length=80, blank=True, default='')
    qty = models.IntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    line_total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    veg = models.BooleanField(default=True)
    customization = models.TextField(blank=True, default='')
    notes = models.TextField(blank=True, default='')
    status = models.CharField(max_length=32, default=STATUS_ACTIVE)
    cancel_reason = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'django_order_items'

    def __str__(self):
        return f'{self.qty}x {self.dish_name} ({self.order_id})'


class Payment(models.Model):
    STATUS_PENDING = 'Pending'
    STATUS_PAID = 'Paid'
    STATUS_FAILED = 'Failed'

    STATUS_CHOICES = [
        (STATUS_PENDING, 'Pending'),
        (STATUS_PAID, 'Paid'),
        (STATUS_FAILED, 'Failed'),
    ]

    id = models.CharField(max_length=64, primary_key=True)
    order = models.ForeignKey(
        Order,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments',
    )
    reservation = models.ForeignKey(
        Reservation,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments',
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments',
    )
    table_number = models.CharField(max_length=16, db_index=True, default='T01')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    method = models.CharField(max_length=64, default='Card')
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default=STATUS_PENDING, db_index=True)
    transaction_id = models.CharField(max_length=128, unique=True)
    gateway_reference = models.CharField(max_length=128, blank=True, default='')
    idempotency_key = models.CharField(max_length=128, unique=True, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'django_payments'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.transaction_id} - ₹{self.amount} ({self.status})'


class StatusAuditLog(models.Model):
    ENTITY_ORDER = 'Order'
    ENTITY_PAYMENT = 'Payment'
    ENTITY_QR = 'QR'
    ENTITY_RESERVATION = 'Reservation'

    entity_type = models.CharField(max_length=32, db_index=True)
    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='audit_logs',
    )
    payment = models.ForeignKey(
        Payment,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='audit_logs',
    )
    reservation = models.ForeignKey(
        Reservation,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='audit_logs',
    )
    actor_role = models.CharField(max_length=32, default='System')
    actor_name = models.CharField(max_length=120, blank=True, default='')
    from_status = models.CharField(max_length=32, blank=True, default='')
    to_status = models.CharField(max_length=32)
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'django_status_audit_logs'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.entity_type}: {self.from_status} -> {self.to_status} ({self.actor_role})'

