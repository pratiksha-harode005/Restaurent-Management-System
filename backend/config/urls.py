from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def api_root(_request):
    return JsonResponse({
        'status': 'ok',
        'service': 'Lunar Restaurant Management API',
        'endpoints': ['/api/orders/', '/api/reservations/', '/api/payments/', '/api/staff/'],
    })


urlpatterns = [
    path('', api_root, name='api-root'),
    path('admin/', admin.site.urls),
    path('api/', include('apps.orders.urls')),
    path('api/', include('apps.reservations.urls')),
    path('api/', include('apps.staff.urls')),
]
