from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    PatientViewSet, PatientMedicalRecordView, PatientVitalsView,
    PatientAllergyView, PatientVisitViewSet, PatientDocumentViewSet
)

router = DefaultRouter()
router.register(r'documents', PatientDocumentViewSet, basename='patient-document')
router.register(r'', PatientViewSet, basename='patient')

urlpatterns = [
    path('', include(router.urls)),
    path('<uuid:patient_pk>/medical-records/', PatientMedicalRecordView.as_view(), name='patient-medical-records'),
    path('<uuid:patient_pk>/vitals/', PatientVitalsView.as_view(), name='patient-vitals'),
    path('<uuid:patient_pk>/allergies/', PatientAllergyView.as_view(), name='patient-allergies'),
]
