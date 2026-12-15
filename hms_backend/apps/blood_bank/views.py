from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Q
from django.utils import timezone
from apps.blood_bank.models import BloodDonor, BloodBag, BloodIssueRequest, BloodIssue
from apps.blood_bank.serializers import (
    BloodDonorSerializer, BloodBagSerializer,
    BloodIssueRequestSerializer, BloodIssueSerializer
)


class BloodDonorViewSet(viewsets.ModelViewSet):
    """ViewSet for managing Blood Donors."""
    queryset = BloodDonor.objects.all()
    serializer_class = BloodDonorSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['full_name', 'phone', 'cnic', 'blood_group']
    ordering_fields = ['created_at', 'full_name', 'last_donation_date']

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user if self.request.user.is_authenticated else None)


class BloodBagViewSet(viewsets.ModelViewSet):
    """ViewSet for managing Blood Bags (Units)."""
    queryset = BloodBag.objects.select_related('donor', 'collected_by').all()
    serializer_class = BloodBagSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['bag_id', 'donor__full_name', 'blood_group', 'status']
    ordering_fields = ['collection_date', 'expiry_date', 'status']

    def get_queryset(self):
        qs = super().get_queryset()
        bg = self.request.query_params.get('blood_group')
        comp = self.request.query_params.get('component_type')
        bag_status = self.request.query_params.get('status')

        if bg:
            qs = qs.filter(blood_group=bg)
        if comp:
            qs = qs.filter(component_type=comp)
        if bag_status:
            qs = qs.filter(status=bag_status)
        return qs

    def perform_create(self, serializer):
        serializer.save(collected_by=self.request.user if self.request.user.is_authenticated else None)

    @action(detail=True, methods=['post'], url_path='update-screening')
    def update_screening(self, request, pk=None):
        """Action to update lab screening test results for a blood bag."""
        bag = self.get_object()
        hiv = request.data.get('hiv_status')
        hep_b = request.data.get('hepatitis_b_status')
        hep_c = request.data.get('hepatitis_c_status')
        syphilis = request.data.get('syphilis_status')

        if hiv in ['PENDING', 'NEGATIVE', 'POSITIVE']:
            bag.hiv_status = hiv
        if hep_b in ['PENDING', 'NEGATIVE', 'POSITIVE']:
            bag.hepatitis_b_status = hep_b
        if hep_c in ['PENDING', 'NEGATIVE', 'POSITIVE']:
            bag.hepatitis_c_status = hep_c
        if syphilis in ['PENDING', 'NEGATIVE', 'POSITIVE']:
            bag.syphilis_status = syphilis

        bag.save()
        serializer = self.get_serializer(bag)
        return Response({
            'message': f'Screening results updated for bag {bag.bag_id}. Status: {bag.get_status_display()}',
            'bag': serializer.data
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='inventory-summary')
    def inventory_summary(self, request):
        """Returns aggregate live stock count of AVAILABLE blood bags grouped by blood group & component type."""
        all_groups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']
        available_bags = BloodBag.objects.filter(status='AVAILABLE')

        # Group by blood group
        group_counts = {}
        for grp in all_groups:
            group_counts[grp] = 0

        counts_qs = available_bags.values('blood_group').annotate(total=Count('id'))
        for item in counts_qs:
            group_counts[item['blood_group']] = item['total']

        stock_units = []
        for grp in all_groups:
            c = group_counts[grp]
            st = 'SUFFICIENT' if c > 5 else ('LOW_STOCK' if c > 2 else 'CRITICAL_LOW')
            stock_units.append({
                'group': grp,
                'count': c,
                'status': st
            })

        # Detailed breakdown by component
        component_breakdown = list(available_bags.values('blood_group', 'component_type').annotate(count=Count('id')))

        # Expiring soon (< 7 days)
        today = timezone.now().date()
        expiring_soon_count = available_bags.filter(expiry_date__lte=today + timezone.timedelta(days=7)).count()

        return Response({
            'summary': {
                'total_available_units': available_bags.count(),
                'low_stock_groups': sum(1 for grp, c in group_counts.items() if c <= 2),
                'expiring_soon_units': expiring_soon_count
            },
            'stock_units': stock_units,
            'component_breakdown': component_breakdown
        }, status=status.HTTP_200_OK)


class BloodIssueRequestViewSet(viewsets.ModelViewSet):
    """ViewSet for managing Blood Issue Requests."""
    queryset = BloodIssueRequest.objects.select_related('patient', 'referring_doctor', 'requested_by').all()
    serializer_class = BloodIssueRequestSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['patient__full_name', 'patient__mrn', 'patient_blood_group', 'status']
    ordering_fields = ['requested_at', 'urgency_level', 'status']

    def perform_create(self, serializer):
        serializer.save(requested_by=self.request.user if self.request.user.is_authenticated else None)

    @action(detail=True, methods=['post'], url_path='process-issue')
    def process_issue(self, request, pk=None):
        """Action for Blood Bank staff to process cross-matching and issue a blood bag for a request."""
        issue_req = self.get_object()
        blood_bag_id = request.data.get('blood_bag_id')
        crossmatch_result = request.data.get('crossmatch_result', 'COMPATIBLE')

        if issue_req.status == 'ISSUED':
            return Response({'error': 'This blood request has already been issued!'}, status=status.HTTP_400_BAD_REQUEST)

        if not blood_bag_id:
            return Response({'error': 'Please select a Blood Bag to issue.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            bag = BloodBag.objects.get(id=blood_bag_id)
        except BloodBag.DoesNotExist:
            return Response({'error': 'Selected Blood Bag does not exist.'}, status=status.HTTP_404_NOT_FOUND)

        if bag.status != 'AVAILABLE':
            return Response({'error': f'Blood Bag {bag.bag_id} is not Available (Current Status: {bag.get_status_display()}).'}, status=status.HTTP_400_BAD_REQUEST)

        if crossmatch_result == 'INCOMPATIBLE':
            issue_req.status = 'CROSS_MATCHING'
            issue_req.save()
            return Response({
                'message': f'Cross-match recorded as INCOMPATIBLE for Bag {bag.bag_id}. Please select a different bag.',
                'request': self.get_serializer(issue_req).data
            }, status=status.HTTP_200_OK)

        # Create BloodIssue
        user = request.user if request.user.is_authenticated else None
        issue = BloodIssue.objects.create(
            issue_request=issue_req,
            blood_bag=bag,
            crossmatch_result='COMPATIBLE',
            crossmatched_by=user,
            crossmatch_datetime=timezone.now(),
            quantity_issued=1,
            issued_by=user,
            issued_datetime=timezone.now()
        )

        issue_serializer = BloodIssueSerializer(issue)
        return Response({
            'message': f'Blood Bag {bag.bag_id} successfully issued to Patient {issue_req.patient.full_name}!',
            'issue': issue_serializer.data
        }, status=status.HTTP_201_CREATED)


class BloodIssueViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet for viewing Blood Issue transaction records."""
    queryset = BloodIssue.objects.select_related(
        'issue_request__patient', 'blood_bag__donor',
        'crossmatched_by', 'issued_by'
    ).all()
    serializer_class = BloodIssueSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = [
        'blood_bag__bag_id', 'issue_request__patient__full_name',
        'issue_request__patient__mrn', 'blood_bag__blood_group'
    ]
    ordering_fields = ['issued_datetime']
