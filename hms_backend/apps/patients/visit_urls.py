from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PatientVisitViewSet

router = DefaultRouter()
router.register(r'', PatientVisitViewSet, basename='patient-visit')

urlpatterns = [
    path('', include(router.urls)),
]
