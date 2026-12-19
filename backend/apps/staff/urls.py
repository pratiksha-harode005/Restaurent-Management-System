from django.urls import path

from . import views

urlpatterns = [
    path('staff/', views.staff_list_create, name='staff-list-create'),
    path('staff/<int:pk>/', views.staff_detail_update, name='staff-detail-update'),
    path('staff/bootstrap/', views.bootstrap_staff, name='staff-bootstrap'),
    path('auth/forgot-password/send-otp/', views.forgot_password_send_otp, name='forgot-password-send-otp'),
    path('auth/forgot-password/send-otp', views.forgot_password_send_otp, name='forgot-password-send-otp-no-slash'),
    path('auth/forgot-password/verify-otp/', views.forgot_password_verify_otp, name='forgot-password-verify-otp'),
    path('auth/forgot-password/verify-otp', views.forgot_password_verify_otp, name='forgot-password-verify-otp-no-slash'),
    path('auth/forgot-password/reset-password/', views.forgot_password_reset_password, name='forgot-password-reset-password'),
    path('auth/forgot-password/reset-password', views.forgot_password_reset_password, name='forgot-password-reset-password-no-slash'),
]
