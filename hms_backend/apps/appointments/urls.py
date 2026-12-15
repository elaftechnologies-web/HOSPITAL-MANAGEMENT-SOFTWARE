from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AppointmentViewSet, OPDTokenReceiptListView

router = DefaultRouter()
router.register(r'', AppointmentViewSet, basename='appointment')

urlpatterns = [
    path('', include(router.urls)),
    path('receipts/', OPDTokenReceiptListView.as_view(), name='opd-receipt-list'),
]

