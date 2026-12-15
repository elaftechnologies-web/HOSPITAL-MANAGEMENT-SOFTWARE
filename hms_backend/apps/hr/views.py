"""
HR & Payroll Views
"""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q
from django.utils import timezone
from .models import Payroll, Attendance, LeaveRequest
from .serializers import (
    PayrollListSerializer, PayrollCreateSerializer, AttendanceSerializer
)


class AttendanceViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.select_related('staff__user').all()
    serializer_class = AttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        date_str = self.request.query_params.get('date', None)
        if date_str:
            qs = qs.filter(date=date_str)
        staff_id = self.request.query_params.get('staff', None)
        if staff_id:
            qs = qs.filter(staff_id=staff_id)
        return qs.order_by('-date')


class PayrollViewSet(viewsets.ModelViewSet):
    """
    CRUD for Staff Payroll & Salary Slips.
    GET    /hr/payroll/                   → List monthly payrolls with search & filters
    POST   /hr/payroll/                   → Generate monthly payroll for staff member
    GET    /hr/payroll/{id}/              → Payroll detail
    PUT    /hr/payroll/{id}/              → Update payroll breakdown
    DELETE /hr/payroll/{id}/              → Delete payroll entry
    POST   /hr/payroll/{id}/mark-paid/    → Mark salary as paid
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Payroll.objects.select_related('staff__user', 'staff__department').all()

        # Search filter
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(staff__user__first_name__icontains=search) |
                Q(staff__user__last_name__icontains=search) |
                Q(staff__employee_id__icontains=search)
            )

        # Status filter
        status_val = self.request.query_params.get('status', None)
        if status_val:
            qs = qs.filter(status=status_val)

        # Month & Year filter
        month = self.request.query_params.get('month', None)
        if month:
            qs = qs.filter(month=month)

        year = self.request.query_params.get('year', None)
        if year:
            qs = qs.filter(year=year)

        return qs.order_by('-year', '-month', '-created_at')

    def get_serializer_class(self):
        if self.action == 'create':
            return PayrollCreateSerializer
        return PayrollListSerializer

    @action(detail=True, methods=['post'], url_path='mark-paid')
    def mark_paid(self, request, pk=None):
        """Mark salary payroll as paid."""
        payroll = self.get_object()
        payroll.status = 'paid'
        payroll.paid_at = timezone.now()
        payroll.payment_reference = request.data.get('reference', f"PAY-{timezone.now().strftime('%Y%m%d%H%M')}")
        payroll.save()

        return Response({
            'message': f"Salary payroll for {payroll.staff.user.full_name} marked as PAID.",
            'status': payroll.status,
            'paid_at': payroll.paid_at
        })
