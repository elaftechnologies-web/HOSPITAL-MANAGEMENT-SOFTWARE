"""
Appointment & OPD Queue API Views
"""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from django.http import HttpResponse
from django.db.models import Q
from django.utils import timezone
from .models import Appointment, OPDToken, QueueState, OPDTokenReceipt
from .serializers import (
    AppointmentListSerializer, AppointmentDetailSerializer, AppointmentCreateSerializer,
    OPDTokenSerializer, OPDTokenReceiptSerializer
)


class AppointmentViewSet(viewsets.ModelViewSet):
    """
    CRUD for Appointments and live OPD Queue.
    GET    /appointments/                → List appointments with search/filters
    POST   /appointments/                → Book appointment (validates double booking & generates OPD Token)
    GET    /appointments/{id}/           → Appointment detail
    PUT    /appointments/{id}/           → Update appointment
    DELETE /appointments/{id}/           → Cancel appointment
    GET    /appointments/today-queue/    → Live OPD Queue for today
    POST   /appointments/{id}/call-next/ → Call token into consultation
    POST   /appointments/{id}/complete/  → Mark appointment & token completed
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Appointment.objects.select_related(
            'patient', 'doctor__user', 'doctor__specialization', 'department', 'token'
        ).all()

        # Search filter (Patient name, MRN, phone)
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(patient__first_name__icontains=search) |
                Q(patient__last_name__icontains=search) |
                Q(patient__mrn__icontains=search) |
                Q(patient__phone__icontains=search)
            )

        # Doctor filter
        doctor_id = self.request.query_params.get('doctor', None)
        if doctor_id:
            qs = qs.filter(doctor_id=doctor_id)

        # Patient filter
        patient_id = self.request.query_params.get('patient', None)
        if patient_id:
            qs = qs.filter(patient_id=patient_id)

        # Department filter
        dept_id = self.request.query_params.get('department', None)
        if dept_id:
            qs = qs.filter(department_id=dept_id)

        # Status filter
        status_val = self.request.query_params.get('status', None)
        if status_val:
            qs = qs.filter(status=status_val)

        # Date filter
        date_val = self.request.query_params.get('date', None)
        if date_val:
            qs = qs.filter(appointment_date=date_val)

        # Patients only see their own appointments
        user = self.request.user
        if user.has_role('PATIENT'):
            qs = qs.filter(patient__user=user)

        return qs.order_by('appointment_date', 'slot_time')

    def get_serializer_class(self):
        if self.action == 'list':
            return AppointmentListSerializer
        if self.action == 'create':
            return AppointmentCreateSerializer
        return AppointmentDetailSerializer

    @action(detail=False, methods=['get'])
    def today_queue(self, request):
        """Retrieve live OPD queue for today."""
        today = timezone.now().date()
        dept_id = request.query_params.get('department', None)
        doctor_id = request.query_params.get('doctor', None)

        qs = OPDToken.objects.select_related(
            'appointment__patient', 'appointment__doctor__user', 'department'
        ).filter(date=today)

        if dept_id:
            qs = qs.filter(department_id=dept_id)
        if doctor_id:
            qs = qs.filter(appointment__doctor_id=doctor_id)

        tokens = qs.order_by('token_number')
        serializer = OPDTokenSerializer(tokens, many=True)

        current_calling = tokens.filter(status='in_progress').first()
        waiting_count = tokens.filter(status='waiting').count()
        completed_count = tokens.filter(status='done').count()

        return Response({
          'date': today,
          'total_tokens': tokens.count(),
          'waiting_count': waiting_count,
          'completed_count': completed_count,
          'current_token': OPDTokenSerializer(current_calling).data if current_calling else None,
          'tokens': serializer.data
        })

    @action(detail=True, methods=['post'])
    def call_next(self, request, pk=None):
        """Call token into doctor's consultation room."""
        appointment = self.get_object()
        if hasattr(appointment, 'token') and appointment.token:
            token = appointment.token
            token.status = 'in_progress'
            token.called_at = timezone.now()
            token.save()

        appointment.status = 'in_progress'
        appointment.save()
        return Response({'message': f"Appointment {appointment.id} called into consultation", 'status': appointment.status})

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Mark appointment and token as completed."""
        appointment = self.get_object()
        if hasattr(appointment, 'token') and appointment.token:
            token = appointment.token
            token.status = 'done'
            token.completed_at = timezone.now()
            token.save()

        appointment.status = 'completed'
        appointment.save()
        return Response({'message': f"Appointment {appointment.id} completed", 'status': appointment.status})

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        """Cancel appointment and skip token."""
        appointment = self.get_object()
        reason = request.data.get('cancellation_reason', 'Cancelled by user')

        if hasattr(appointment, 'token') and appointment.token:
            token = appointment.token
            token.status = 'skipped'
            token.save()

        appointment.status = 'cancelled'
        appointment.cancellation_reason = reason
        appointment.save()
        return Response({'message': f"Appointment cancelled", 'status': appointment.status})

    @action(detail=True, methods=['get'], url_path='token-receipt-pdf')
    def token_receipt_pdf(self, request, pk=None):
        """
        Generate & return the OPD Token + Fee Receipt as an A5 PDF.
        Idempotent: same token/receipt numbers every time.
        On subsequent calls (reprints) increments reprint_count only.
        """
        from apps.reports.models import ReportTemplate
        from apps.reports.defaults import get_default_config
        from apps.reports.pdf_generator import build_opd_token_receipt_pdf

        appointment = self.get_object()

        # Ensure token exists
        if not hasattr(appointment, 'token') or not appointment.token:
            return Response(
                {'error': 'No OPD token found for this appointment.'},
                status=status.HTTP_404_NOT_FOUND
            )
        token = appointment.token

        # Ensure receipt record exists (handles legacy appointments gracefully)
        if not hasattr(token, 'receipt') or not token.receipt:
            from .models import OPDReceiptCounter
            from django.db import transaction as db_transaction
            with db_transaction.atomic():
                receipt_number = OPDReceiptCounter.next_receipt_number()
                receipt = OPDTokenReceipt.objects.create(
                    token=token,
                    receipt_number=receipt_number,
                    fee_amount=0,
                    payment_method='cash',
                    amount_in_words='N/A',
                    operator=request.user if request.user.is_authenticated else None,
                )
        else:
            receipt = token.receipt
            # Track reprint count
            OPDTokenReceipt.objects.filter(pk=receipt.pk).update(
                reprint_count=receipt.reprint_count + 1
            )
            receipt.refresh_from_db()

        # Fetch active ReportTemplate for OPD_TOKEN_RECEIPT
        template = ReportTemplate.objects.filter(
            report_type='OPD_TOKEN_RECEIPT', is_active=True
        ).first()
        layout_config = template.layout_config if template else get_default_config('OPD_TOKEN_RECEIPT')

        # Build report_data dict
        patient = appointment.patient
        doctor = appointment.doctor

        # Doctor PMDC / license number
        pmdc = getattr(doctor, 'pmdc_no', '') or getattr(doctor, 'license_no', '') or doctor.employee_id

        # Doctor specialization
        try:
            spec_name = doctor.specialization.name if doctor.specialization else doctor.department.name
        except Exception:
            spec_name = appointment.department.name

        token_label = f"T-{token.token_number:03d}"

        report_data = {
            'report_type': 'OPD_TOKEN_RECEIPT',
            'report_id': receipt.receipt_number,
            # Token & Receipt identifiers
            'token_number': token_label,
            'token_number_raw': token.token_number,
            'receipt_number': receipt.receipt_number,
            # Patient
            'patient_name': patient.full_name if hasattr(patient, 'full_name') else f"{patient.first_name} {patient.last_name}",
            'patient_id': patient.mrn if hasattr(patient, 'mrn') else str(patient.id)[:8],
            'age_gender': f"{patient.age if hasattr(patient, 'age') else '—'} Y / {getattr(patient, 'gender', '—')}",
            # Appointment
            'appointment_date': appointment.appointment_date.strftime('%d-%b-%Y'),
            'slot_time': appointment.slot_time.strftime('%I:%M %p') if appointment.slot_time else '—',
            'appointment_type': appointment.get_appointment_type_display(),
            # Doctor
            'doctor_name': doctor.user.full_name if hasattr(doctor, 'user') else 'Dr. Attending',
            'doctor_qualification': getattr(doctor, 'qualification', ''),
            'doctor_reg_number': pmdc,
            'department_name': appointment.department.name,
            'specialization': spec_name,
            # Fee
            'fee_amount': str(receipt.fee_amount),
            'payment_method': receipt.get_payment_method_display(),
            'amount_in_words': receipt.amount_in_words,
            # Operational
            'operator_name': receipt.operator.get_full_name() if receipt.operator else 'Reception',
            'reprint_count': receipt.reprint_count,
            'issued_at': token.issued_at.strftime('%d-%b-%Y %I:%M %p') if token.issued_at else '—',
            # Document title
            'document_title': 'OPD TOKEN & FEE RECEIPT',
        }

        try:
            pdf_bytes = build_opd_token_receipt_pdf(layout_config, report_data)
            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            fname = f"OPD_Token_{token_label}_{receipt.receipt_number}.pdf"
            response['Content-Disposition'] = f'inline; filename="{fname}"'
            return response
        except Exception as e:
            return Response(
                {'error': f'PDF generation failed: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class OPDTokenReceiptListView(APIView):
    """
    Search OPD token receipts for Reprint page.
    GET /appointments/receipts/?search=<name|mrn|receipt_number>&date=YYYY-MM-DD
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = OPDTokenReceipt.objects.select_related(
            'token__appointment__patient',
            'token__appointment__doctor__user',
            'token__department',
            'operator',
        ).order_by('-created_at')

        search = request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(receipt_number__icontains=search) |
                Q(token__appointment__patient__first_name__icontains=search) |
                Q(token__appointment__patient__last_name__icontains=search) |
                Q(token__appointment__patient__mrn__icontains=search)
            )

        date_val = request.query_params.get('date', '')
        if date_val:
            qs = qs.filter(token__date=date_val)

        dept_id = request.query_params.get('department', '')
        if dept_id:
            qs = qs.filter(token__department_id=dept_id)

        # Limit to 50 results for performance
        qs = qs[:50]

        data = []
        for r in qs:
            appt = r.token.appointment
            patient = appt.patient
            doctor = appt.doctor
            data.append({
                'receipt_id': r.id,
                'receipt_number': r.receipt_number,
                'token_number': f"T-{r.token.token_number:03d}",
                'appointment_id': appt.id,
                'patient_name': patient.full_name if hasattr(patient, 'full_name') else f"{patient.first_name} {patient.last_name}",
                'patient_mrn': getattr(patient, 'mrn', ''),
                'doctor_name': doctor.user.full_name if hasattr(doctor, 'user') else '—',
                'department_name': r.token.department.name,
                'appointment_date': str(appt.appointment_date),
                'slot_time': str(appt.slot_time),
                'fee_amount': str(r.fee_amount),
                'payment_method': r.get_payment_method_display(),
                'reprint_count': r.reprint_count,
                'issued_at': r.created_at.strftime('%d-%b-%Y %I:%M %p'),
            })

        return Response({'count': len(data), 'results': data})

