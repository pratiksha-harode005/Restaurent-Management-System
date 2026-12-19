from django.urls import path
from . import views

urlpatterns = [
    path('health/', views.health_check, name='api-health'),
    path('health', views.health_check, name='api-health-no-slash'),
    path('reservations/', views.reservations_list_create, name='reservations-list-create'),
    path('reservations', views.reservations_list_create, name='reservations-list-create-no-slash'),
    path('reservations/availability/', views.reservation_availability, name='reservations-availability'),
    path('reservations/availability', views.reservation_availability, name='reservations-availability-no-slash'),
    path('reservations/<str:pk>/', views.reservation_detail, name='reservation-detail'),
    path('reservations/<str:pk>', views.reservation_detail, name='reservation-detail-no-slash'),
    path('reservations/<str:pk>/confirm/', views.reservation_confirm, name='reservation-confirm'),
    path('reservations/<str:pk>/confirm', views.reservation_confirm, name='reservation-confirm-no-slash'),
    path('reservations/<str:pk>/cancel/', views.reservation_cancel, name='reservation-cancel'),
    path('reservations/<str:pk>/cancel', views.reservation_cancel, name='reservation-cancel-no-slash'),
    path('reservations/<str:pk>/reschedule/', views.reservation_reschedule, name='reservation-reschedule'),
    path('reservations/<str:pk>/reschedule', views.reservation_reschedule, name='reservation-reschedule-no-slash'),
]

