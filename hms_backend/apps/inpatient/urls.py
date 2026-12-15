from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    WardViewSet, BedViewSet, AdmissionViewSet,
    OperationTheatreViewSet, OTSurgeryViewSet, OTSurgeryConsumableViewSet
)

router = DefaultRouter()
router.register(r'wards', WardViewSet, basename='ward')
router.register(r'beds', BedViewSet, basename='bed')
router.register(r'admissions', AdmissionViewSet, basename='admission')
router.register(r'ot-rooms', OperationTheatreViewSet, basename='ot-room')
router.register(r'ot-surgeries', OTSurgeryViewSet, basename='ot-surgery')
router.register(r'ot-consumables', OTSurgeryConsumableViewSet, basename='ot-consumable')

urlpatterns = [
    path('', include(router.urls)),
]
