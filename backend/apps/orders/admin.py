from django.contrib import admin
from .models import Customer, Order, OrderItem, Payment, RestaurantTable, StatusAuditLog, TableQR


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'phone', 'created_at')


@admin.register(RestaurantTable)
class RestaurantTableAdmin(admin.ModelAdmin):
    list_display = ('table_number', 'name', 'capacity', 'area', 'dining_type', 'status')


@admin.register(TableQR)
class TableQRAdmin(admin.ModelAdmin):
    list_display = ('qr_code', 'table_number', 'is_active', 'status', 'active_from', 'active_until')
    list_filter = ('is_active', 'status')


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'kot_id', 'table_number', 'status', 'payment_status', 'total_amount', 'created_at')
    list_filter = ('status', 'payment_status')


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display = ('order', 'dish_name', 'qty', 'unit_price', 'line_total')


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('id', 'transaction_id', 'table_number', 'amount', 'method', 'status', 'created_at')
    list_filter = ('status', 'method')


@admin.register(StatusAuditLog)
class StatusAuditLogAdmin(admin.ModelAdmin):
    list_display = ('entity_type', 'from_status', 'to_status', 'actor_role', 'created_at')
    list_filter = ('entity_type', 'actor_role')

