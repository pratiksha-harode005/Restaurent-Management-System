from django.contrib import admin
from .models import Reservation, ReservationHistory


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = (
        'booking_ref',
        'customer_name',
        'table_number',
        'reservation_date',
        'reservation_time',
        'duration_minutes',
        'status',
        'payment_status',
        'qr_status',
        'created_by_portal',
    )
    list_filter = ('status', 'payment_status', 'qr_status', 'created_by_portal')
    search_fields = ('id', 'booking_ref', 'customer_name', 'email', 'table_number')


@admin.register(ReservationHistory)
class ReservationHistoryAdmin(admin.ModelAdmin):
    list_display = ('reservation', 'action', 'actor_portal', 'previous_status', 'new_status', 'created_at')
    list_filter = ('action', 'actor_portal')

