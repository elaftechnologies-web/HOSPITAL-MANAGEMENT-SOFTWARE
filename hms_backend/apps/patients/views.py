"""
Patient Views
"""
from rest_framework import generics, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from django.db.models import Q, Prefetch
from django.utils import timezone

from .models import (
    Patient, MedicalRecord, Allergy, Vitals, ChronicCondition,
    PatientVisit, PatientVisitLog, PatientDocument
)
from .serializers import (
    PatientListSerializer, PatientDetailSerializer, PatientCreateSerializer,
    MedicalRecordSerializer, AllergySerializer, VitalsSerializer, ChronicConditionSerializer,
    PatientVisitSerializer, PatientVisitCheckInSerializer, DoctorConsultationSubmitSerializer,
    PatientDocumentSerializer
)
from apps.authentication.permissions import IsAdminOrReceptionist, IsAdminOrClinical, IsPatientOwnerOrStaff, IsReceptionist
from apps.staff.models import Staff, Department
from apps.pharmacy.models import Drug, Prescription, PrescriptionItem
from apps.laboratory.models import LabTest, TestRequest, TestRequestItem


class PatientViewSet(ModelViewSet):
    """
    CRUD for patients with nested sub-resources.
    GET    /patients/           → List
    POST   /patients/           → Create
    GET    /patients/{id}/      → Detail
    PUT    /patients/{id}/      → Update
    DELETE /patients/{id}/      → Soft delete
    GET    /patients/search/    → Search
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Patient.objects.select_related('user').prefetch_related(
            'emergency_contacts', 'allergies', 'chronic_conditions',
            Prefetch('vitals', queryset=Vitals.objects.order_by('-created_at'))
        )
        user = self.request.user
        if user.has_role('PATIENT'):
            qs = qs.filter(user=user)

        search_query = self.request.query_params.get('search') or self.request.query_params.get('q')
        if search_query:
            q = search_query.strip()
            qs = qs.filter(
                Q(first_name__icontains=q) |
                Q(last_name__icontains=q) |
                Q(mrn__icontains=q) |
                Q(cnic__icontains=q) |
                Q(phone__icontains=q)
            )
        return qs

    def get_serializer_class(self):
        if self.action == 'list':
            return PatientListSerializer
        if self.action == 'create':
            return PatientCreateSerializer
        return PatientDetailSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [IsAdminOrReceptionist()]
        if self.action in ['update', 'partial_update', 'destroy']:
            return [IsAdminOrClinical()]
        return [permissions.IsAuthenticated()]

    @action(detail=False, methods=['get'])
    def search(self, request):
        """Search patients by name, MRN, CNIC, or phone."""
        q = request.query_params.get('q', '').strip()
        if not q or len(q) < 2:
            return Response({'results': [], 'message': 'Query must be at least 2 characters'})

        queryset = Patient.objects.filter(
            Q(mrn__icontains=q) |
            Q(first_name__icontains=q) |
            Q(last_name__icontains=q) |
            Q(cnic__icontains=q) |
            Q(phone__icontains=q)
        )[:20]

        serializer = PatientListSerializer(queryset, many=True)
        return Response({'results': serializer.data, 'count': len(serializer.data)})

    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):
        """Full patient timeline — records, vitals, lab, prescriptions."""
        patient = self.get_object()
        return Response({
            'patient': PatientDetailSerializer(patient).data,
            'medical_records': MedicalRecordSerializer(
                patient.medical_records.all()[:10], many=True
            ).data,
            'vitals': VitalsSerializer(
                patient.vitals.all()[:20], many=True
            ).data,
        })


class PatientVisitViewSet(ModelViewSet):
    """
    Linked Patient Workflow ViewSet (Reception -> Doctor -> Lab -> Reception Print -> Admin Oversight)
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = PatientVisitSerializer

    def get_queryset(self):
        user = self.request.user
        qs = PatientVisit.objects.select_related(
            'patient', 'doctor', 'doctor__user', 'doctor__department',
            'department', 'prescription', 'lab_request', 'checked_in_by', 'printed_by'
        ).prefetch_related(
            'status_logs', 'status_logs__performed_by',
            'prescription__items', 'prescription__items__drug',
            'lab_request__items', 'lab_request__items__test', 'lab_request__items__report'
        )

        status_param = self.request.query_params.get('status')
        doctor_id = self.request.query_params.get('doctor')
        patient_id = self.request.query_params.get('patient')
        date_param = self.request.query_params.get('date')
        search = self.request.query_params.get('search')

        if user.has_role('DOCTOR') and not user.has_role('ADMIN') and not user.has_role('SUPER_ADMIN'):
            if hasattr(user, 'staff_profile'):
                qs = qs.filter(doctor=user.staff_profile)

        if status_param:
            qs = qs.filter(status=status_param)
        if doctor_id:
            qs = qs.filter(doctor_id=doctor_id)
        if patient_id:
            qs = qs.filter(patient_id=patient_id)
        if date_param:
            qs = qs.filter(created_at__date=date_param)
        if search:
            qs = qs.filter(
                Q(visit_number__icontains=search) |
                Q(patient__first_name__icontains=search) |
                Q(patient__last_name__icontains=search) |
                Q(patient__mrn__icontains=search) |
                Q(patient__cnic__icontains=search) |
                Q(patient__phone__icontains=search)
            )

        return qs

    @action(detail=False, methods=['post'], url_path='check-in')
    def check_in(self, request):
        """STEP 1A: Reception OPD check-in & doctor assignment."""
        serializer = PatientVisitCheckInSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        patient = None
        if data.get('patient_id'):
            patient = Patient.objects.get(pk=data['patient_id'])
        elif data.get('new_patient'):
            create_serializer = PatientCreateSerializer(data=data['new_patient'], context={'request': request})
            create_serializer.is_valid(raise_exception=True)
            patient = create_serializer.save()

        doctor = Staff.objects.get(pk=data['doctor_id'])
        department = None
        if data.get('department_id'):
            department = Department.objects.get(pk=data['department_id'])
        elif doctor.department:
            department = doctor.department

        fee = data.get('consultation_fee')
        if not fee and hasattr(doctor, 'fee_structure'):
            fee = doctor.fee_structure.consultation_fee
        elif not fee:
            fee = 0

        visit = PatientVisit.objects.create(
            patient=patient,
            doctor=doctor,
            department=department,
            visit_type='opd',
            chief_complaint=data.get('chief_complaint', ''),
            consultation_fee=fee,
            checked_in_by=request.user,
            status='CHECKED_IN'
        )
        visit.log_status_change('CHECKED_IN', user=request.user, notes=f"OPD Check-in & assigned to Dr. {doctor.user.full_name}")

        from apps.notifications.service import notify
        notify(
            recipient=doctor.user,
            category="appointment",
            title=f"New Patient Waiting: {patient.full_name}",
            message=f"{patient.full_name} checked in and is waiting in your OPD queue.",
            priority="normal",
            link="/doctor/patients",
            idempotency_key=f"checkin_{visit.id}",
        )

        return Response(PatientVisitSerializer(visit).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='triage')
    def triage(self, request):
        """STEP 1B: Emergency Triage & Quick Registration."""
        from .serializers import EmergencyTriageSerializer
        serializer = EmergencyTriageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        patient = None
        if data.get('patient_id'):
            patient = Patient.objects.get(pk=data['patient_id'])
        elif data.get('quick_patient'):
            q_data = data['quick_patient']
            patient = Patient.objects.create(
                first_name=q_data.get('first_name', 'Emergency'),
                last_name=q_data.get('last_name', 'Patient'),
                dob=q_data.get('dob', '2000-01-01'),
                gender=q_data.get('gender', 'M'),
                phone=q_data.get('phone', '+923000000000'),
                address='Emergency Arrival',
                registered_by=request.user
            )

        triage_lvl = data.get('triage_level', 'red')

        # Auto-assign available ER Doctor if not specified
        doctor = None
        if data.get('doctor_id'):
            doctor = Staff.objects.get(pk=data['doctor_id'])
        else:
            er_staff = Staff.objects.filter(role__name='DOCTOR', is_active=True).first()
            if not er_staff:
                er_staff = Staff.objects.filter(is_active=True).first()
            doctor = er_staff

        visit = PatientVisit.objects.create(
            patient=patient,
            doctor=doctor,
            department=doctor.department if doctor else None,
            visit_type='emergency',
            triage_level=triage_lvl,
            chief_complaint=data.get('chief_complaint', 'Emergency Triage'),
            checked_in_by=request.user,
            status='TRIAGED'
        )
        visit.log_status_change('TRIAGED', user=request.user, notes=f"Emergency Triage: {triage_lvl.upper()} priority assigned.")

        from apps.notifications.service import notify, notify_role, notify_admin
        prio = "critical" if triage_lvl == "red" else ("urgent" if triage_lvl == "yellow" else "normal")
        if doctor and doctor.user:
            notify(
                recipient=doctor.user,
                category="emergency",
                title=f"EMERGENCY Patient ({triage_lvl.upper()}): {patient.full_name}",
                message=f"New emergency triage patient assigned to your queue.",
                priority=prio,
                link="/doctor/patients",
                idempotency_key=f"er_triage_{visit.id}_doc",
            )
        if triage_lvl == "red":
            notify_admin(
                category="admin",
                title=f"CRITICAL ER Triage: {patient.full_name}",
                message=f"Critical Emergency patient triaged at ER.",
                priority="critical",
                link="/admin/emergency",
                idempotency_key=f"er_triage_{visit.id}_admin",
            )

        return Response(PatientVisitSerializer(visit).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='consult')
    def consult(self, request, pk=None):
        """STEP 2: Doctor Consultation & Multi-Destination Selection."""
        visit = self.get_object()
        serializer = DoctorConsultationSubmitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        diagnosis_notes = data['diagnosis_notes']
        medicines = data.get('medicines', [])
        lab_test_ids = data.get('lab_test_ids', [])
        admit_ipd = data.get('admit_to_ipd', False)
        schedule_ot = data.get('schedule_ot', False)
        priority = data.get('priority', 'routine')

        visit.diagnosis_notes = diagnosis_notes
        visit.consulted_at = timezone.now()

        orders_count = 0

        # 1. Prescription creation
        if medicines:
            prescription = Prescription.objects.create(
                patient=visit.patient,
                doctor=visit.doctor,
                notes=diagnosis_notes,
                status='pending'
            )
            for m in medicines:
                drug = Drug.objects.get(pk=m['drug_id'])
                PrescriptionItem.objects.create(
                    prescription=prescription,
                    drug=drug,
                    dosage=m.get('dosage', '1 tablet'),
                    frequency=m.get('frequency', 'bd'),
                    duration_days=m.get('duration_days', 5),
                    quantity_prescribed=m.get('duration_days', 5) * 2,
                    instructions=m.get('instructions', '')
                )
            visit.prescription = prescription
            orders_count += 1

        # 2. Lab Request creation
        if lab_test_ids:
            test_req = TestRequest.objects.create(
                patient=visit.patient,
                requested_by=request.user,
                priority=priority,
                status='pending',
                clinical_notes=diagnosis_notes
            )
            for test_id in lab_test_ids:
                test_obj = LabTest.objects.get(pk=test_id)
                TestRequestItem.objects.create(
                    request=test_req,
                    test=test_obj,
                    status='pending'
                )
            visit.lab_request = test_req
            orders_count += 1

        # Determine next status based on multi-destination selections
        new_status = 'READY_TO_PRINT'
        if admit_ipd:
            new_status = 'ADMISSION_REQUIRED'
        elif schedule_ot:
            new_status = 'OT_REQUIRED'
        elif orders_count > 1:
            new_status = 'MULTI_DEPT_PENDING'
        elif medicines:
            new_status = 'PHARMACY_PENDING'
        elif lab_test_ids:
            new_status = 'LAB_PENDING'

        visit.status = new_status
        visit.save()
        visit.log_status_change(new_status, user=request.user, notes=f"Doctor submitted consultation notes. Status: {new_status}")

        return Response(PatientVisitSerializer(visit).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='check-ready')
    def check_ready(self, request, pk=None):
        """Check if all department tasks are complete and update visit status."""
        visit = self.get_object()
        current_status = visit.check_and_update_cascade_status(user=request.user)
        return Response({'visit_id': str(visit.id), 'status': current_status, 'status_display': visit.get_status_display()})

    @action(detail=True, methods=['post'], url_path='print')
    def print_slip(self, request, pk=None):
        """STEP 6: Receptionist prints final slip and completes visit."""
        if not (request.user.has_role('RECEPTIONIST') or request.user.has_role('ADMIN') or request.user.is_superuser):
            return Response(
                {"detail": "Permission denied. Only Receptionists can print the final master slip."},
                status=status.HTTP_403_FORBIDDEN
            )

        visit = self.get_object()

        if visit.status != 'COMPLETED':
            visit.printed_at = timezone.now()
            visit.printed_by = request.user
            visit.log_status_change('COMPLETED', user=request.user, notes="Final master slip printed & payment collected by Reception.")

        serialized_visit = PatientVisitSerializer(visit).data

        consultation_fee = float(visit.consultation_fee or 0)
        lab_fee_total = 0.0
        if visit.lab_request:
            for item in visit.lab_request.items.all():
                lab_fee_total += float(item.test.price)

        grand_total = consultation_fee + lab_fee_total

        return Response({
            'visit': serialized_visit,
            'billing_summary': {
                'consultation_fee': consultation_fee,
                'lab_fee_total': lab_fee_total,
                'grand_total': grand_total
            },
            'printed_by': request.user.full_name,
            'printed_at': visit.printed_at or timezone.now()
        }, status=status.HTTP_200_OK)


class PatientMedicalRecordView(generics.ListCreateAPIView):
    serializer_class = MedicalRecordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return MedicalRecord.objects.filter(
            patient_id=self.kwargs['patient_pk']
        ).select_related('created_by')

    def perform_create(self, serializer):
        patient = Patient.objects.get(pk=self.kwargs['patient_pk'])
        serializer.save(patient=patient)


class PatientVitalsView(generics.ListCreateAPIView):
    serializer_class = VitalsSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Vitals.objects.filter(patient_id=self.kwargs['patient_pk'])

    def perform_create(self, serializer):
        patient = Patient.objects.get(pk=self.kwargs['patient_pk'])
        serializer.save(patient=patient)


class PatientAllergyView(generics.ListCreateAPIView):
    serializer_class = AllergySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Allergy.objects.filter(patient_id=self.kwargs['patient_pk'])

    def perform_create(self, serializer):
        patient = Patient.objects.get(pk=self.kwargs['patient_pk'])
        serializer.save(patient=patient)


class PatientDocumentViewSet(ModelViewSet):
    """
    CRUD ViewSet for Patient Documents with file upload, category filtering & RBAC.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = PatientDocumentSerializer

    def get_queryset(self):
        qs = PatientDocument.objects.select_related('patient', 'uploaded_by').all()
        user = self.request.user

        patient_id = self.request.query_params.get('patient')
        if patient_id:
            qs = qs.filter(patient_id=patient_id)

        cat = self.request.query_params.get('category')
        if cat:
            qs = qs.filter(category=cat)

        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(notes__icontains=search))

        # Confidential protection: non-clinical users only see non-confidential docs
        if not (user.is_superuser or user.has_role('ADMIN') or user.has_role('DOCTOR') or user.has_role('NURSE')):
            qs = qs.filter(Q(is_confidential=False) | Q(uploaded_by=user))

        return qs.order_by('-created_at')

    def perform_create(self, serializer):
        uploaded_file = self.request.FILES.get('file')
        file_type = ''
        file_size = 0
        if uploaded_file:
            ext = uploaded_file.name.split('.')[-1].lower() if '.' in uploaded_file.name else ''
            file_type = ext
            file_size = uploaded_file.size

        serializer.save(
            uploaded_by=self.request.user,
            file_type=file_type,
            file_size_bytes=file_size
        )




