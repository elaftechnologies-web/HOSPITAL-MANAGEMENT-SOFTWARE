"""
Laboratory Views
"""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q
from django.db import transaction
from django.utils import timezone
from .models import TestCategory, LabTest, TestRequest, TestRequestItem, LabReport
from .serializers import (
    LabTestSerializer, TestRequestListSerializer, TestRequestDetailSerializer,
    TestRequestCreateSerializer, LabReportSerializer
)


class LabTestViewSet(viewsets.ModelViewSet):
    queryset = LabTest.objects.filter(is_active=True).select_related('category')
    serializer_class = LabTestSerializer
    permission_classes = [permissions.IsAuthenticated]


class TestRequestViewSet(viewsets.ModelViewSet):
    """
    CRUD for Laboratory Test Requests & Results.
    GET    /laboratory/requests/               → List lab test requests with search & status filters
    POST   /laboratory/requests/               → Create lab request for patient
    GET    /laboratory/requests/{id}/          → Detail with items & reports
    PUT    /laboratory/requests/{id}/          → Update request
    DELETE /laboratory/requests/{id}/          → Cancel request
    POST   /laboratory/requests/{id}/status/   → Update workflow status
    POST   /laboratory/requests/{id}/result/   → Save lab findings report
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = TestRequest.objects.select_related('patient', 'requested_by').prefetch_related('items__test', 'items__report').all()

        # Search filter
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(patient__first_name__icontains=search) |
                Q(patient__last_name__icontains=search) |
                Q(patient__mrn__icontains=search) |
                Q(items__test__name__icontains=search)
            ).distinct()

        # Status filter
        status_val = self.request.query_params.get('status', None)
        if status_val:
            qs = qs.filter(status=status_val)

        return qs.order_by('-created_at')

    def get_serializer_class(self):
        if self.action == 'list':
            return TestRequestListSerializer
        if self.action == 'create':
            return TestRequestCreateSerializer
        return TestRequestDetailSerializer

    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        """Update workflow status of lab request — cascades to linked PatientVisit."""
        test_req = self.get_object()
        new_status = request.data.get('status')
        if new_status not in ['pending', 'sample_collected', 'in_progress', 'completed', 'cancelled']:
            return Response({'error': 'Invalid status'}, status=status.HTTP_400_BAD_REQUEST)

        test_req.status = new_status
        test_req.save()
        test_req.items.update(status=new_status if new_status != 'sample_collected' else 'in_progress')

        # Cascade into linked PatientVisit
        self._cascade_visit_status(test_req, new_status, request.user)

        return Response({'message': f"Status updated to {new_status}", 'status': test_req.status})

    @action(detail=True, methods=['post'])
    def add_result(self, request, pk=None):
        """Add lab result report findings — cascades visit to READY_TO_PRINT when all tests complete."""
        test_req = self.get_object()
        value = request.data.get('value', 'Normal')
        unit = request.data.get('unit', '')
        reference_range = request.data.get('reference_range', '')
        interpretation = request.data.get('interpretation', '')
        is_abnormal = request.data.get('is_abnormal', False)

        with transaction.atomic():
            item = test_req.items.first()
            if not item:
                return Response({'error': 'No test item found in request'}, status=status.HTTP_400_BAD_REQUEST)

            report, created = LabReport.objects.update_or_create(
                request_item=item,
                defaults={
                    'value': value,
                    'unit': unit,
                    'reference_range': reference_range,
                    'interpretation': interpretation,
                    'is_abnormal': is_abnormal,
                    'technician': request.user if request.user.is_authenticated else None
                }
            )

            item.status = 'completed'
            item.save()

            # Check if ALL items for this request are now completed
            all_completed = not test_req.items.exclude(status='completed').exists()
            if all_completed:
                test_req.status = 'completed'
                test_req.save()
                self._cascade_visit_status(test_req, 'completed', request.user)
            else:
                test_req.status = 'in_progress'
                test_req.save()
                self._cascade_visit_status(test_req, 'in_progress', request.user)

            return Response({'message': 'Lab report saved and marked completed', 'report': LabReportSerializer(report).data})

    def _cascade_visit_status(self, test_req, lab_status, user):
        """Cascade lab status changes to linked PatientVisit records."""
        try:
            from apps.patients.models import PatientVisit
            for visit in PatientVisit.objects.filter(lab_request=test_req):
                if lab_status == 'in_progress' and visit.status in ('LAB_PENDING', 'WITH_DOCTOR', 'MULTI_DEPT_PENDING'):
                    visit.log_status_change('LAB_IN_PROGRESS', user=user, notes="Lab test processing started.")
                elif lab_status == 'completed':
                    visit.check_and_update_cascade_status(user=user)
        except Exception:
            pass  # Never block lab staff due to visit cascade errors

