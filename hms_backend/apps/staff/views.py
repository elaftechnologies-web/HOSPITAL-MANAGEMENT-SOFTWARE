"""
Staff & Department Views
"""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q
from .models import Department, Specialization, Staff, DoctorFee, Shift, DutyRoster, DoctorSchedule
from .serializers import (
    DepartmentSerializer, SpecializationSerializer, StaffListSerializer,
    StaffDetailSerializer, StaffCreateUpdateSerializer, DoctorScheduleSerializer,
    DutyRosterSerializer
)
from apps.authentication.permissions import IsAdminUser, IsAdminOrClinical


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminUser()]
        return [permissions.IsAuthenticated()]


class SpecializationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Specialization.objects.all()
    serializer_class = SpecializationSerializer
    permission_classes = [permissions.IsAuthenticated]


class StaffViewSet(viewsets.ModelViewSet):
    """
    CRUD for Staff & Doctors.
    GET    /staff/            → List with search & filters
    POST   /staff/            → Create staff profile + user account
    GET    /staff/{id}/       → Detail
    PUT    /staff/{id}/       → Update
    DELETE /staff/{id}/       → Soft delete / Deactivate
    GET    /staff/doctors/    → Doctor dropdown listing
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Staff.objects.select_related('user', 'department', 'specialization', 'fee_structure').all()
        
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(employee_id__icontains=search) |
                Q(user__first_name__icontains=search) |
                Q(user__last_name__icontains=search) |
                Q(user__phone__icontains=search) |
                Q(designation__icontains=search) |
                Q(qualification__icontains=search)
            )

        # Department filter
        dept_id = self.request.query_params.get('department', None)
        if dept_id:
            qs = qs.filter(department_id=dept_id)

        # Role / Designation filter
        role_name = self.request.query_params.get('role', None)
        if role_name:
            qs = qs.filter(user__roles__name=role_name)

        designation = self.request.query_params.get('designation', None)
        if designation:
            qs = qs.filter(designation=designation)

        return qs.order_by('-created_at')

    def get_serializer_class(self):
        if self.action == 'list':
            return StaffListSerializer
        if self.action in ['create', 'update', 'partial_update']:
            return StaffCreateUpdateSerializer
        return StaffDetailSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminUser()]
        return [permissions.IsAuthenticated()]

    @action(detail=False, methods=['get'])
    def doctors(self, request):
        """List active doctors for appointment dropdowns."""
        doctors = Staff.objects.filter(
            is_active=True,
            user__roles__name='DOCTOR'
        ).select_related('user', 'department', 'specialization', 'fee_structure').distinct()
        serializer = StaffListSerializer(doctors, many=True)
        return Response({'results': serializer.data, 'count': doctors.count()})


class DoctorScheduleViewSet(viewsets.ModelViewSet):
    queryset = DoctorSchedule.objects.select_related('doctor__user').all()
    serializer_class = DoctorScheduleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        doc_id = self.request.query_params.get('doctor', None)
        if doc_id:
            qs = qs.filter(doctor_id=doc_id)
        return qs


class DutyRosterViewSet(viewsets.ModelViewSet):
    queryset = DutyRoster.objects.select_related('staff__user', 'department', 'shift').all()
    serializer_class = DutyRosterSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        date_str = self.request.query_params.get('date', None)
        if date_str:
            qs = qs.filter(date=date_str)
        dept_id = self.request.query_params.get('department', None)
        if dept_id:
            qs = qs.filter(department_id=dept_id)
        return qs
