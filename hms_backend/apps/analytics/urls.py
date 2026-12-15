from django.urls import path
from .views import (
    DashboardSummaryView, ReportsOverviewAPIView, PatientReportAPIView,
    RevenueReportAPIView, BedOccupancyReportAPIView, LabReportAPIView,
    RadiologyReportAPIView, BloodBankReportAPIView, PharmacyReportAPIView,
    DoctorLoadReportAPIView, OTReportAPIView, StaffAttendanceReportAPIView,
    GlobalSearchAPIView
)

urlpatterns = [
    path('dashboard-summary/', DashboardSummaryView.as_view(), name='dashboard-summary'),
    path('global-search/', GlobalSearchAPIView.as_view(), name='global-search'),
    path('reports/overview/', ReportsOverviewAPIView.as_view(), name='reports-overview'),
    path('reports/patients/', PatientReportAPIView.as_view(), name='reports-patients'),
    path('reports/revenue/', RevenueReportAPIView.as_view(), name='reports-revenue'),
    path('reports/bed-occupancy/', BedOccupancyReportAPIView.as_view(), name='reports-bed-occupancy'),
    path('reports/lab/', LabReportAPIView.as_view(), name='reports-lab'),
    path('reports/radiology/', RadiologyReportAPIView.as_view(), name='reports-radiology'),
    path('reports/blood-bank/', BloodBankReportAPIView.as_view(), name='reports-blood-bank'),
    path('reports/pharmacy/', PharmacyReportAPIView.as_view(), name='reports-pharmacy'),
    path('reports/doctors/', DoctorLoadReportAPIView.as_view(), name='reports-doctors'),
    path('reports/ot/', OTReportAPIView.as_view(), name='reports-ot'),
    path('reports/staff-attendance/', StaffAttendanceReportAPIView.as_view(), name='reports-staff-attendance'),
]
