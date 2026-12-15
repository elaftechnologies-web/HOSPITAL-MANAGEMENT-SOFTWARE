from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import LabTestViewSet, TestRequestViewSet

router = DefaultRouter()
router.register(r'tests', LabTestViewSet, basename='lab-test')
router.register(r'requests', TestRequestViewSet, basename='test-request')

urlpatterns = [
    path('', include(router.urls)),
]
