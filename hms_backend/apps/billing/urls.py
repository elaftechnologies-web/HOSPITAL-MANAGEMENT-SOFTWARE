from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import InvoiceViewSet, ServiceChargeViewSet

router = DefaultRouter()
router.register(r'service-charges', ServiceChargeViewSet, basename='service-charge')
router.register(r'invoices', InvoiceViewSet, basename='invoice')

urlpatterns = [
    path('', include(router.urls)),
]
