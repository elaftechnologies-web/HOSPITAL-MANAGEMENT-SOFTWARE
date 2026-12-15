"""
Inpatient, Ward & OT Management Views
"""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import transaction
from django.utils import timezone
from .models import (
    Ward, Bed, Admission, DischargeSummary,
    OperationTheatre, OTSurgery, OTSurgeryConsumable
)
from .serializers import (
    WardSerializer, BedSerializer, AdmissionSerializer,
    AdmissionCreateSerializer, DischargeSerializer,
    OperationTheatreSerializer, OTSurgerySerializer, OTSurgeryConsumableSerializer
)
from apps.staff.models import Department


class WardViewSet(viewsets.ModelViewSet):
    queryset = Ward.objects.filter(is_active=True).prefetch_related('beds')
    serializer_class = WardSerializer
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request, *args, **kwargs):
        # Auto-seed default wards & beds if empty
        if not Ward.objects.exists():
            with transaction.atomic():
                dept, _ = Department.objects.get_or_create(name="General Medicine", defaults={'code': 'GENMED'})
                
                icu = Ward.objects.create(name="Intensive Care Unit (ICU)", ward_type="icu", floor="3rd Floor", department=dept, total_beds=6, charge_per_day=15000)
                gen_m = Ward.objects.create(name="General Male Ward", ward_type="general", floor="1st Floor", department=dept, total_beds=10, charge_per_day=3000)
                gen_f = Ward.objects.create(name="General Female Ward", ward_type="general", floor="1st Floor", department=dept, total_beds=10, charge_per_day=3000)
                priv = Ward.objects.create(name="VIP Private Rooms", ward_type="private", floor="2nd Floor", department=dept, total_beds=4, charge_per_day=10000)

                for w in [icu, gen_m, gen_f, priv]:
                    for i in range(1, w.total_beds + 1):
                        Bed.objects.create(ward=w, bed_number=f"{w.ward_type[:3].upper()}-{i:02d}", status='available')

        return super().list(request, *args, **kwargs)


class BedViewSet(viewsets.ModelViewSet):
    queryset = Bed.objects.select_related('ward').all()
    serializer_class = BedSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        ward_id = self.request.query_params.get('ward', None)
        if ward_id:
            qs = qs.filter(ward_id=ward_id)
        status_val = self.request.query_params.get('status', None)
        if status_val:
            qs = qs.filter(status=status_val)
        return qs.order_by('ward', 'bed_number')


class AdmissionViewSet(viewsets.ModelViewSet):
    """
    CRUD for Inpatient Admissions & Discharges.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Admission.objects.select_related('patient', 'bed__ward', 'attending_doctor__user').all()
        status_val = self.request.query_params.get('status', None)
        if status_val:
            qs = qs.filter(status=status_val)
        return qs.order_by('-created_at')

    def get_serializer_class(self):
        if self.action == 'create':
            return AdmissionCreateSerializer
        return AdmissionSerializer

    @action(detail=True, methods=['post'])
    def discharge(self, request, pk=None):
        """Discharge patient, free bed to available, and record summary."""
        admission = self.get_object()
        serializer = DischargeSerializer(data=request.data, context={'admission': admission, 'request': request})
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            discharge_diag = serializer.validated_data['discharge_diagnosis']
            treatment = serializer.validated_data['treatment_given']
            instructions = serializer.validated_data['discharge_instructions']

            DischargeSummary.objects.create(
                admission=admission,
                discharge_diagnosis=discharge_diag,
                treatment_given=treatment,
                discharge_instructions=instructions,
                created_by=request.user if request.user.is_authenticated else None
            )

            admission.status = 'discharged'
            admission.actual_discharge = timezone.now()
            admission.save()

            if admission.bed:
                bed = admission.bed
                bed.status = 'available'
                bed.save()

            return Response({
                'message': f"Patient {admission.patient.full_name} discharged successfully. Bed {admission.bed.bed_number if admission.bed else ''} is now available.",
                'status': admission.status
            })


# ─── Operation Theatre (OT) ViewSets ───────────────────────────────────────────

class OperationTheatreViewSet(viewsets.ModelViewSet):
    queryset = OperationTheatre.objects.filter(is_active=True)
    serializer_class = OperationTheatreSerializer
    permission_classes = [permissions.IsAuthenticated]


class OTSurgeryViewSet(viewsets.ModelViewSet):
    queryset = OTSurgery.objects.select_related(
        'patient', 'admission', 'ot_room', 'lead_surgeon__user', 'anesthetist__user'
    ).prefetch_related('consumables__item').all()
    serializer_class = OTSurgerySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        status_param = self.request.query_params.get('status', None)
        if status_param:
            qs = qs.filter(status=status_param)
        return qs


class OTSurgeryConsumableViewSet(viewsets.ModelViewSet):
    """
    ViewSet for recording consumables used during surgery.
    POST /api/v1/inpatient/ot-consumables/
    """
    queryset = OTSurgeryConsumable.objects.select_related('surgery', 'item__stock').all()
    serializer_class = OTSurgeryConsumableSerializer
    permission_classes = [permissions.IsAuthenticated]
