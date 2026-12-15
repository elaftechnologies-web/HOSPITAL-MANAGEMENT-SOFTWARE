from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import StaffViewSet, DepartmentViewSet, SpecializationViewSet, DoctorScheduleViewSet, DutyRosterViewSet

from .attendance_views import (
    VerifyQRAttendanceAPIView, AttendanceSummaryAPIView,
    AttendanceListAPIView, ManualAttendanceOverrideAPIView,
    RegenerateQRTokenAPIView, StaffIDCardPDFAPIView
)

router = DefaultRouter()
router.register(r'departments', DepartmentViewSet, basename='department')
router.register(r'specializations', SpecializationViewSet, basename='specialization')
router.register(r'schedules', DoctorScheduleViewSet, basename='doctor-schedule')
router.register(r'roster', DutyRosterViewSet, basename='duty-roster')
router.register(r'', StaffViewSet, basename='staff')

urlpatterns = [
    path('attendance/verify-qr/', VerifyQRAttendanceAPIView.as_view(), name='attendance-verify-qr'),
    path('attendance/summary/', AttendanceSummaryAPIView.as_view(), name='attendance-summary'),
    path('attendance/manual-override/', ManualAttendanceOverrideAPIView.as_view(), name='attendance-manual-override'),
    path('attendance/', AttendanceListAPIView.as_view(), name='attendance-list'),
    path('me/id-card-pdf/', StaffIDCardPDFAPIView.as_view(), name='staff-my-id-card-pdf'),
    path('<str:pk>/id-card-pdf/', StaffIDCardPDFAPIView.as_view(), name='staff-id-card-pdf'),
    path('', include(router.urls)),
]
