import os
import sys
import django

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")
django.setup()

from rest_framework.test import APIRequestFactory, force_authenticate
from apps.authentication.models import User
from apps.analytics.views import (
    ReportsOverviewAPIView, PatientReportAPIView, RevenueReportAPIView,
    BedOccupancyReportAPIView, LabReportAPIView, RadiologyReportAPIView,
    BloodBankReportAPIView, PharmacyReportAPIView, DoctorLoadReportAPIView,
    OTReportAPIView, StaffAttendanceReportAPIView
)

def test_reports():
    user = User.objects.filter(is_superuser=True).first() or User.objects.first()
    factory = APIRequestFactory()
    
    views = [
        ('Overview', ReportsOverviewAPIView, '/api/v1/analytics/reports/overview/'),
        ('Patients', PatientReportAPIView, '/api/v1/analytics/reports/patients/'),
        ('Revenue', RevenueReportAPIView, '/api/v1/analytics/reports/revenue/'),
        ('Bed Occupancy', BedOccupancyReportAPIView, '/api/v1/analytics/reports/bed-occupancy/'),
        ('Lab', LabReportAPIView, '/api/v1/analytics/reports/lab/'),
        ('Radiology', RadiologyReportAPIView, '/api/v1/analytics/reports/radiology/'),
        ('Blood Bank', BloodBankReportAPIView, '/api/v1/analytics/reports/blood-bank/'),
        ('Pharmacy', PharmacyReportAPIView, '/api/v1/analytics/reports/pharmacy/'),
        ('Doctor Load', DoctorLoadReportAPIView, '/api/v1/analytics/reports/doctors/'),
        ('OT Surgeries', OTReportAPIView, '/api/v1/analytics/reports/ot/'),
        ('Staff Attendance', StaffAttendanceReportAPIView, '/api/v1/analytics/reports/staff-attendance/'),
    ]
    
    print("Testing backend report API endpoints:")
    for name, view_cls, path in views:
        req = factory.get(path, {'preset': 'month'})
        force_authenticate(req, user=user)
        view = view_cls.as_view()
        try:
            resp = view(req)
            print(f"[{name}] Path: {path} -> Status: {resp.status_code}")
            if resp.status_code != 200:
                print(f"   Error Data: {resp.data}")
        except Exception as e:
            print(f"[{name}] Path: {path} -> EXCEPTION: {e}")

if __name__ == '__main__':
    test_reports()
