from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.blood_bank.views import (
    BloodDonorViewSet, BloodBagViewSet,
    BloodIssueRequestViewSet, BloodIssueViewSet
)

router = DefaultRouter()
router.register(r'donors', BloodDonorViewSet, basename='blood-donors')
router.register(r'bags', BloodBagViewSet, basename='blood-bags')
router.register(r'requests', BloodIssueRequestViewSet, basename='blood-requests')
router.register(r'issues', BloodIssueViewSet, basename='blood-issues')

urlpatterns = [
    path('', include(router.urls)),
]
