"""
MEDCARE HMS — Root URL Configuration
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView

urlpatterns = [
    # Django Admin
    path('django-admin/', admin.site.urls),

    # API v1
    path('api/v1/', include([
        # Authentication
        path('auth/', include('apps.authentication.urls')),

        # Core Modules
        path('patients/', include('apps.patients.urls')),
        path('visits/', include('apps.patients.visit_urls')),
        path('appointments/', include('apps.appointments.urls')),
        path('opd/', include('apps.appointments.opd_urls')),
        path('staff/', include('apps.staff.urls')),
        path('departments/', include('apps.staff.dept_urls')),
        path('pharmacy/', include('apps.pharmacy.urls')),
        path('lab/', include('apps.laboratory.urls')),
        path('billing/', include('apps.billing.urls')),
        path('inpatient/', include('apps.inpatient.urls')),
        path('wards/', include('apps.inpatient.urls')),
        path('admissions/', include('apps.inpatient.urls')),
        path('inventory/', include('apps.inventory.urls')),
        path('hr/', include('apps.hr.urls')),
        path('analytics/', include('apps.analytics.urls')),
        path('notifications/', include('apps.notifications.urls')),
        path('reports/', include('apps.reports.urls')),
        path('blood-bank/', include('apps.blood_bank.urls')),
    ])),

    # API Documentation
    path('api/v1/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/v1/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/v1/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
]

if settings.DEBUG:
    try:
        import debug_toolbar
        urlpatterns += [path('__debug__/', include(debug_toolbar.urls))]
    except ImportError:
        pass

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
