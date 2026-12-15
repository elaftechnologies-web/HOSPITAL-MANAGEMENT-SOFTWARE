from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    DrugViewSet, DrugCategoryViewSet, PrescriptionViewSet,
    DrugBatchViewSet, StockAdjustmentViewSet, PharmacyPOSViewSet,
    PharmacyReportsViewSet
)

router = DefaultRouter()
router.register(r'categories', DrugCategoryViewSet, basename='drug-category')
router.register(r'medicines', DrugViewSet, basename='drug')
router.register(r'drugs', DrugViewSet, basename='drug-alias')
router.register(r'batches', DrugBatchViewSet, basename='drug-batch')
router.register(r'adjustments', StockAdjustmentViewSet, basename='stock-adjustment')
router.register(r'prescriptions', PrescriptionViewSet, basename='prescription')
router.register(r'pos', PharmacyPOSViewSet, basename='pharmacy-pos')
router.register(r'reports', PharmacyReportsViewSet, basename='pharmacy-reports')

urlpatterns = [
    path('', include(router.urls)),
]
