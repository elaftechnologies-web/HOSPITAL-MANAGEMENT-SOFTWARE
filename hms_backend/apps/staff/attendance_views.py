import uuid
import io
import qrcode
from datetime import datetime, time
from decimal import Decimal
from django.utils import timezone
from django.db.models import Q
from django.http import HttpResponse
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions

from .models import Staff, StaffAttendance, Department
from apps.authentication.permissions import IsAdminUser, IsHROfficer, CanManualAttendance

class VerifyQRAttendanceAPIView(APIView):
    """
    Real-Time Server-Side QR Verification & Attendance Check-In / Check-Out.
    POST /api/v1/staff/attendance/verify-qr/
    Body: { "qr_token": "uuid-string" }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        qr_token = request.data.get('qr_token', '').strip()
        if not qr_token:
            return Response({'error': 'QR token is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Lookup staff member server-side
        staff = Staff.objects.filter(qr_token=qr_token, is_active=True).select_related('user', 'department').first()
        if not staff:
            return Response({'error': 'Invalid or inactive staff QR card'}, status=status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        today = now.date()

        staff_data = {
            'id': staff.id,
            'employee_id': staff.employee_id,
            'name': staff.user.full_name,
            'designation': staff.designation.title(),
            'department': staff.department.name if staff.department else 'General Administration',
            'avatar': staff.user.avatar.url if staff.user.avatar else None
        }

        # Check existing attendance record for today
        attendance = StaffAttendance.objects.filter(staff=staff, date=today).first()

        # Case 1: First scan today → Check-In
        if not attendance:
            is_late = now.time() > time(9, 15)
            att_status = 'late' if is_late else 'present'

            try:
                attendance = StaffAttendance.objects.create(
                    staff=staff,
                    date=today,
                    check_in=now,
                    status=att_status,
                    method='qr_scan'
                )
                return Response({
                    'action': 'check_in',
                    'message': f"CHECK-IN RECORDED at {now.strftime('%I:%M %p')}" + (" (Late Arrival)" if is_late else ""),
                    'check_in_time': now.strftime('%I:%M %p'),
                    'status': att_status,
                    'staff': staff_data
                }, status=status.HTTP_200_OK)
            except Exception:
                attendance = StaffAttendance.objects.filter(staff=staff, date=today).first()

        # Case 2: Checked in, but not checked out yet → Check-Out
        if attendance and attendance.check_in and not attendance.check_out:
            attendance.check_out = now
            duration_secs = (now - attendance.check_in).total_seconds()
            hours = Decimal(max(0, duration_secs / 3600.0)).quantize(Decimal('0.01'))
            attendance.hours_worked = hours
            attendance.save()

            return Response({
                'action': 'check_out',
                'message': f"CHECK-OUT RECORDED at {now.strftime('%I:%M %p')}. Total worked: {hours} hrs.",
                'check_in_time': attendance.check_in.strftime('%I:%M %p'),
                'check_out_time': now.strftime('%I:%M %p'),
                'hours_worked': float(hours),
                'status': attendance.status,
                'staff': staff_data
            }, status=status.HTTP_200_OK)

        # Case 3: Already completed check-in & check-out today
        return Response({
            'action': 'already_completed',
            'message': 'Attendance already completed for today.',
            'check_in_time': attendance.check_in.strftime('%I:%M %p') if (attendance and attendance.check_in) else None,
            'check_out_time': attendance.check_out.strftime('%I:%M %p') if (attendance and attendance.check_out) else None,
            'hours_worked': float(attendance.hours_worked) if (attendance and attendance.hours_worked) else 0.0,
            'staff': staff_data
        }, status=status.HTTP_200_OK)


class AttendanceSummaryAPIView(APIView):
    """GET /api/v1/staff/attendance/summary/ → Today's attendance summary dashboard stats."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        today = timezone.now().date()
        total_staff = Staff.objects.filter(is_active=True).count()
        today_att = StaffAttendance.objects.filter(date=today)

        present_count = today_att.filter(status__in=['present', 'late']).count()
        late_count = today_att.filter(status='late').count()
        leave_count = today_att.filter(status='on_leave').count()
        absent_count = max(0, total_staff - (present_count + leave_count))

        return Response({
            'date': today.strftime('%Y-%m-%d'),
            'total_staff': total_staff,
            'present_count': present_count,
            'late_count': late_count,
            'leave_count': leave_count,
            'absent_count': absent_count
        })


class AttendanceListAPIView(APIView):
    """GET /api/v1/staff/attendance/ → Filterable staff attendance audit log."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = StaffAttendance.objects.select_related('staff__user', 'staff__department', 'recorded_by').all()

        search = request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(staff__user__first_name__icontains=search) |
                Q(staff__user__last_name__icontains=search) |
                Q(staff__employee_id__icontains=search)
            )

        dept_id = request.query_params.get('department_id')
        if dept_id:
            qs = qs.filter(staff__department_id=dept_id)

        att_status = request.query_params.get('status')
        if att_status:
            qs = qs.filter(status=att_status)

        date_str = request.query_params.get('date')
        if date_str:
            qs = qs.filter(date=date_str)

        staff_id = request.query_params.get('staff_id')
        if staff_id:
            qs = qs.filter(staff_id=staff_id)

        records = []
        for att in qs[:150]:
            records.append({
                'id': att.id,
                'staff_id': att.staff.id,
                'employee_id': att.staff.employee_id,
                'staff_name': att.staff.user.full_name,
                'department': att.staff.department.name if att.staff.department else 'General',
                'designation': att.staff.designation.title(),
                'date': att.date.strftime('%Y-%m-%d'),
                'check_in': att.check_in.strftime('%I:%M %p') if att.check_in else None,
                'check_out': att.check_out.strftime('%I:%M %p') if att.check_out else None,
                'status': att.status,
                'method': att.method,
                'hours_worked': float(att.hours_worked),
                'notes': att.notes,
                'recorded_by_name': att.recorded_by.full_name if att.recorded_by else None
            })

        return Response({'results': records, 'count': len(records)})


class ManualAttendanceOverrideAPIView(APIView):
    """POST /api/v1/staff/attendance/manual-override/ → Permission-based manual attendance entry."""
    permission_classes = [CanManualAttendance]

    def post(self, request):
        staff_id = request.data.get('staff_id')
        date_str = request.data.get('date', timezone.now().date().strftime('%Y-%m-%d'))
        att_status = request.data.get('status', 'present')
        notes = request.data.get('notes', '').strip()
        check_in_str = request.data.get('check_in')
        check_out_str = request.data.get('check_out')

        if not staff_id or not notes:
            return Response({'error': 'Staff ID and manual override reason/note are required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            staff = Staff.objects.get(pk=staff_id)
        except Staff.DoesNotExist:
            return Response({'error': 'Staff not found'}, status=status.HTTP_404_NOT_FOUND)

        att_date = datetime.strptime(date_str, '%Y-%m-%d').date()

        check_in_dt = None
        check_out_dt = None
        hours = Decimal('0.00')

        if check_in_str:
            try:
                check_in_dt = timezone.make_aware(datetime.combine(att_date, datetime.strptime(check_in_str, '%H:%M').time()))
            except ValueError:
                pass

        if check_out_str:
            try:
                check_out_dt = timezone.make_aware(datetime.combine(att_date, datetime.strptime(check_out_str, '%H:%M').time()))
            except ValueError:
                pass

        if check_in_dt and check_out_dt:
            duration_secs = (check_out_dt - check_in_dt).total_seconds()
            hours = Decimal(max(0, duration_secs / 3600.0)).quantize(Decimal('0.01'))

        attendance, _ = StaffAttendance.objects.update_or_create(
            staff=staff,
            date=att_date,
            defaults={
                'check_in': check_in_dt,
                'check_out': check_out_dt,
                'status': att_status,
                'method': 'manual',
                'notes': notes,
                'hours_worked': hours,
                'recorded_by': request.user
            }
        )

        return Response({
            'message': f"Manual attendance updated for {staff.user.full_name}.",
            'id': attendance.id
        })


class RegenerateQRTokenAPIView(APIView):
    """POST /api/v1/staff/<id>/regenerate-qr-token/ → Regenerate staff ID card QR token."""
    permission_classes = [IsHROfficer]

    def post(self, request, pk):
        try:
            staff = Staff.objects.get(pk=pk)
        except Staff.DoesNotExist:
            return Response({'error': 'Staff not found'}, status=status.HTTP_404_NOT_FOUND)

        staff.qr_token = uuid.uuid4()
        staff.save(update_fields=['qr_token'])

        return Response({
            'message': f"New QR security token generated for {staff.user.full_name}.",
            'new_qr_token': str(staff.qr_token)
        })


class StaffIDCardPDFAPIView(APIView):
    """GET /api/v1/staff/<id>/id-card-pdf/ → Generates double-sided print-ready vector PDF ID card."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk='me'):
        staff = None
        if str(pk).lower() in ['me', 'current', 'my']:
            staff = getattr(request.user, 'staff_profile', None)
        
        if not staff:
            from django.db.models import Q
            staff = Staff.objects.select_related('user', 'department').filter(
                Q(id=pk) | Q(employee_id=pk) | Q(user__id=pk)
            ).first()

        if not staff:
            staff = getattr(request.user, 'staff_profile', None)

        if not staff:
            return Response({'error': 'No active staff profile found for this user.'}, status=status.HTTP_404_NOT_FOUND)

        # Access control: Regular staff can download their OWN ID card. Admin/HR can download ANY staff ID card.
        is_owner = (staff.user_id == request.user.id)
        is_admin_or_hr = request.user.is_admin() or request.user.roles.filter(name__in=['HR_OFFICER', 'ADMIN', 'SUPER_ADMIN']).exists()
        if not is_owner and not is_admin_or_hr:
            return Response({'error': 'You do not have permission to view or download another staff member\'s ID card.'}, status=status.HTTP_403_FORBIDDEN)

        if not staff.qr_token:
            staff.qr_token = uuid.uuid4()
            staff.save(update_fields=['qr_token'])

        # Load ReportTemplate layout config for STAFF_ID_CARD if customized by Super Admin
        from apps.reports.models import ReportTemplate
        from apps.reports.defaults import get_default_config
        from apps.reports.pdf_generator import build_dynamic_pdf

        template = ReportTemplate.objects.filter(report_type='STAFF_ID_CARD', is_active=True).first()
        layout_config = template.layout_config if template else get_default_config('STAFF_ID_CARD')

        clean_staff_name = staff.user.full_name.replace(' ', '_')
        clean_emp_id = staff.employee_id.replace(' ', '_')
        filename = f"ID_Card_{clean_staff_name}_{clean_emp_id}.pdf"

        report_data = {
            'report_type': 'STAFF_ID_CARD',
            'report_id': staff.employee_id,
            'staff_name': staff.user.full_name,
            'employee_id': staff.employee_id,
            'designation': staff.designation.title(),
            'department': staff.department.name if staff.department else 'General Administration',
            'blood_group': staff.blood_group or 'O+',
            'contact_number': getattr(staff.user, 'phone', '') or '+92 (042) 111-MEDCARE',
            'emergency_contact': getattr(staff.user, 'phone', '') or '+92 300 1234567',
            'validity_period': '2026 – 2028 (2 Years)',
            'return_address': 'If found, please return to: MedCare General Hospital, Main Boulevard, Medical City',
            'qr_token': str(staff.qr_token),
            'avatar': staff.user.avatar.path if staff.user.avatar else None,
            'avatar_url': staff.user.avatar.path if staff.user.avatar else None,
        }

        try:
            pdf_bytes = build_dynamic_pdf(layout_config, report_data)
            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            response['Content-Disposition'] = f'inline; filename="{filename}"'
            return response
        except Exception as e:
            return Response({'error': f'Failed to generate ID Card PDF: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
