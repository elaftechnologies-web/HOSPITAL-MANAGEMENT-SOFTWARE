from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ReportTemplateViewSet, DynamicReportPDFExportView, PrescriptionPDFExportView,
    InvoicePDFExportView, UniversalReportPDFExportView, BloodBankIssuePDFExportView
)

router = DefaultRouter()
router.register('templates', ReportTemplateViewSet, basename='report-templates')

urlpatterns = [
    path('', include(router.urls)),
    path('lab/<str:report_id>/pdf/', DynamicReportPDFExportView.as_view(), name='lab-report-pdf'),
    path('prescription/<str:rx_id>/pdf/', PrescriptionPDFExportView.as_view(), name='prescription-pdf'),
    path('invoice/<str:invoice_id>/pdf/', InvoicePDFExportView.as_view(), name='invoice-pdf'),
    path('blood-bank/<str:pk>/pdf/', BloodBankIssuePDFExportView.as_view(), name='blood-bank-issue-pdf'),
    path('blood-bank/pdf/', BloodBankIssuePDFExportView.as_view(), name='blood-bank-latest-pdf'),
    path('generate-pdf/', UniversalReportPDFExportView.as_view(), name='universal-generate-pdf'),
]
