from django.urls import path

from . import views

urlpatterns = [
    path('staff/', views.staff_list_create, name='staff-list-create'),
    path('staff/<int:pk>/', views.staff_detail_update, name='staff-detail-update'),
    path('staff/bootstrap/', views.bootstrap_staff, name='staff-bootstrap'),
]
