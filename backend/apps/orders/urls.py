from django.urls import path
from . import views

urlpatterns = [
    path('qr/validate/', views.validate_qr, name='qr-validate'),
    path('qr/validate', views.validate_qr, name='qr-validate-no-slash'),
    path('orders/', views.orders_list_create, name='orders-list-create'),
    path('orders', views.orders_list_create, name='orders-list-create-no-slash'),
    path('orders/<str:pk>/', views.order_update, name='orders-detail'),
    path('orders/<str:pk>/status/', views.order_update_status, name='order-update-status'),
    path('orders/<str:pk>/status', views.order_update_status, name='order-update-status-no-slash'),
    path('orders/<str:pk>/items/<int:item_id>/cancel/', views.order_cancel_item, name='order-cancel-item'),
    path('orders/<str:pk>/items/<int:item_id>/cancel', views.order_cancel_item, name='order-cancel-item-no-slash'),
    path('orders/<str:pk>/note/', views.order_update_note, name='order-update-note'),
    path('orders/<str:pk>/note', views.order_update_note, name='order-update-note-no-slash'),
    path('payments/', views.payments_list_create, name='payments-list-create'),
    path('payments', views.payments_list_create, name='payments-list-create-no-slash'),
]

