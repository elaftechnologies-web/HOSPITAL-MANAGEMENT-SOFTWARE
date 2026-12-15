"""
API Views for Report Format Builder and Dynamic PDF Exports
"""
from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from apps.authentication.permissions import IsSuperAdminOnly
from rest_framework.permissions import IsAuthenticated
from .models import ReportTemplate, ReportTemplateVersion
from .serializers import ReportTemplateSerializer, ReportTemplateVersionSerializer
from .defaults import REPORT_TYPES, get_default_config, REPORT_FIELDS_SCHEMA
from .pdf_generator import build_dynamic_pdf


class ReportTemplateViewSet(viewsets.ModelViewSet):
    """
    Super Admin API for Report Format Builder templates.
    """
    queryset = ReportTemplate.objects.all()
    serializer_class = ReportTemplateSerializer
    permission_classes = [IsSuperAdminOnly]
    lookup_field = 'report_type'

    def _ensure_templates_exist(self):
        """Auto-creates initial ReportTemplate records for all REPORT_TYPES if missing."""
        for code, name in REPORT_TYPES:
            if not ReportTemplate.objects.filter(report_type=code).exists():
                default_cfg = get_default_config(code)
                template = ReportTemplate.objects.create(
                    report_type=code,
                    name=name,
                    description=f"System template layout for {name}",
                    layout_config=default_cfg,
                    draft_config=default_cfg,
                    version=1,
                    status='published',
                    is_active=True
                )
                # Create initial version
                ReportTemplateVersion.objects.create(
                    template=template,
                    version_number=1,
                    layout_config=default_cfg,
                    notes="Initial system default version"
                )

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        self._ensure_templates_exist()

    def list(self, request, *args, **kwargs):
        self._ensure_templates_exist()
        return super().list(request, *args, **kwargs)

    def retrieve(self, request, *args, **kwargs):
        self._ensure_templates_exist()
        return super().retrieve(request, *args, **kwargs)

    @action(detail=True, methods=['post'], url_path='save-draft')
    def save_draft(self, request, report_type=None):
        template = self.get_object()
        draft_config = request.data.get('draft_config') or request.data.get('layout_config')
        if not draft_config:
            return Response({'error': 'draft_config JSON object is required'}, status=status.HTTP_400_BAD_REQUEST)

        template.draft_config = draft_config
        template.status = 'draft'
        template.updated_by = request.user
        template.save()

        serializer = self.get_serializer(template)
        return Response({'message': 'Draft configuration saved successfully', 'template': serializer.data})

    @action(detail=True, methods=['post'], url_path='publish')
    def publish(self, request, report_type=None):
        template = self.get_object()
        config_to_publish = template.draft_config or template.layout_config or get_default_config(report_type)

        new_version = template.version + 1
        template.layout_config = config_to_publish
        template.draft_config = config_to_publish
        template.version = new_version
        template.status = 'published'
        template.updated_by = request.user
        template.save()

        # Archive version history
        notes = request.data.get('notes', f'Published version {new_version}')
        ReportTemplateVersion.objects.create(
            template=template,
            version_number=new_version,
            layout_config=config_to_publish,
            published_by=request.user,
            notes=notes
        )

        serializer = self.get_serializer(template)
        return Response({'message': f'Report template published as Version {new_version}!', 'template': serializer.data})

    @action(detail=True, methods=['post'], url_path='revert')
    def revert(self, request, report_type=None):
        template = self.get_object()
        target_version = request.data.get('version_number')
        if not target_version:
            return Response({'error': 'version_number is required to revert'}, status=status.HTTP_400_BAD_REQUEST)

        version_obj = template.versions.filter(version_number=target_version).first()
        if not version_obj:
            return Response({'error': f'Version {target_version} not found in history'}, status=status.HTTP_404_NOT_FOUND)

        new_version = template.version + 1
        template.layout_config = version_obj.layout_config
        template.draft_config = version_obj.layout_config
        template.version = new_version
        template.status = 'published'
        template.updated_by = request.user
        template.save()

        ReportTemplateVersion.objects.create(
            template=template,
            version_number=new_version,
            layout_config=version_obj.layout_config,
            published_by=request.user,
            notes=f'Reverted to configuration from Version {target_version}'
        )

        serializer = self.get_serializer(template)
        return Response({'message': f'Reverted successfully to Version {target_version} (Published as v{new_version})', 'template': serializer.data})

    @action(detail=True, methods=['post'], url_path='reset-default')
    def reset_default(self, request, report_type=None):
        template = self.get_object()
        default_cfg = get_default_config(template.report_type)

        new_version = template.version + 1
        template.layout_config = default_cfg
        template.draft_config = default_cfg
        template.version = new_version
        template.status = 'published'
        template.updated_by = request.user
        template.save()

        ReportTemplateVersion.objects.create(
            template=template,
            version_number=new_version,
            layout_config=default_cfg,
            published_by=request.user,
            notes='Reset to system default template layout'
        )

        serializer = self.get_serializer(template)
        return Response({'message': 'Report template reset to system defaults!', 'template': serializer.data})

    @action(detail=True, methods=['post'], url_path='preview-pdf')
    def preview_pdf(self, request, report_type=None):
        template = self.get_object()
        config = request.data.get('layout_config') or template.draft_config or template.layout_config
        sample_data = request.data.get('sample_data') or {
            'report_id': 'LAB-2026-08892',
            'sample_id': 'SMP-991823',
            'patient_name': 'Eleanor Vance',
            'patient_id': 'MRN-884920',
            'age_gender': '32 Y / Female',
            'sample_type': 'Blood (EDTA)',
            'collection_time': '2026-08-18 09:30 AM',
            'reporting_time': '2026-08-18 04:15 PM',
            'referred_by': 'Dr. Sarah Khan (Consultant Physician)',
            'test_name': 'Complete Blood Count (CBC) with Differential',
            'test_category': 'Hematology & Clinical Pathology',
            'result_value': '14.5',
            'unit': 'g/dL',
            'reference_range': '13.5 - 17.5',
            'status_flag': 'NORMAL',
            'clinical_notes': 'Patient sample exhibits normal erythrocyte and leukocyte morphology.',
            'document_title': f'{template.name.upper()}'
        }

        try:
            pdf_bytes = build_dynamic_pdf(config, sample_data, sample_mode=True)
            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            response['Content-Disposition'] = f'inline; filename="{report_type}_preview.pdf"'
            return response
        except Exception as e:
            return Response({'error': f'PDF generation failed: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BloodBankIssuePDFExportView(APIView):
    """API for rendering & downloading actual Blood Bank Issue / Crossmatch Slips using real database records."""
    permission_classes = [IsAuthenticated]

    def get(self, request, pk=None):
        from apps.blood_bank.models import BloodIssue
        
        issue_obj = None
        if pk:
            issue_obj = BloodIssue.objects.select_related(
                'issue_request__patient', 'issue_request__referring_doctor',
                'blood_bag__donor', 'crossmatched_by', 'issued_by'
            ).filter(id=pk).first()

        if not issue_obj:
            issue_obj = BloodIssue.objects.select_related(
                'issue_request__patient', 'issue_request__referring_doctor',
                'blood_bag__donor', 'crossmatched_by', 'issued_by'
            ).first()

        template = ReportTemplate.objects.filter(report_type='BLOOD_BANK_REPORT', is_active=True).first()
        layout_config = template.layout_config if template else get_default_config('BLOOD_BANK_REPORT')

        if issue_obj:
            req = issue_obj.issue_request
            patient = req.patient
            bag = issue_obj.blood_bag
            donor = bag.donor

            report_data = {
                'report_type': 'BLOOD_BANK_REPORT',
                'report_id': f"BB-ISSUE-{issue_obj.id}",
                # Receiver / Patient Info
                'patient_name': patient.full_name if hasattr(patient, 'full_name') else f"{patient.first_name} {patient.last_name}",
                'patient_id': patient.mrn if hasattr(patient, 'mrn') else str(patient.id)[:8],
                'patient_age': getattr(patient, 'age', 'N/A'),
                'patient_gender': getattr(patient, 'gender', 'N/A'),
                'ward_bed': req.ward_bed or 'General Ward / Emergency',
                'referring_doctor': req.referring_doctor_name or (req.referring_doctor.get_full_name() if req.referring_doctor else 'Duty Physician'),
                'diagnosis_reason': req.diagnosis_reason,
                'patient_blood_group': req.patient_blood_group,
                'urgency_level': req.get_urgency_level_display(),
                # Issued Unit & Donor Traceability Info
                'blood_group': bag.blood_group,
                'bag_number': bag.bag_id,
                'component_type': bag.get_component_type_display(),
                'donor_id': f"DONOR-{donor.id}" if donor else 'Anonymous Donor',
                'donor_name': donor.full_name if donor else 'Anonymous Donor',
                'donor_age': getattr(donor, 'age', 'N/A'),
                'donor_gender': getattr(donor, 'gender', 'N/A'),
                'donor_cnic': getattr(donor, 'cnic', 'N/A'),
                'donor_hemoglobin': f"{donor.hemoglobin_level} g/dL" if donor else 'N/A',
                'collection_date': bag.collection_date.strftime('%Y-%m-%d %H:%M') if bag.collection_date else 'N/A',
                'expiry_date': str(bag.expiry_date) if bag.expiry_date else 'N/A',
                'screening_results': f"HIV: {bag.hiv_status} | HepB: {bag.hepatitis_b_status} | HepC: {bag.hepatitis_c_status} | Syphilis: {bag.syphilis_status}",
                # Cross-match & Issue Details
                'crossmatch_result': issue_obj.get_crossmatch_result_display(),
                'crossmatched_by': issue_obj.crossmatched_by.get_full_name() if issue_obj.crossmatched_by else 'Duty Hematologist',
                'crossmatch_datetime': issue_obj.crossmatch_datetime.strftime('%Y-%m-%d %H:%M') if issue_obj.crossmatch_datetime else 'N/A',
                'quantity_issued': f"{issue_obj.quantity_issued} Unit(s)",
                'issued_by': issue_obj.issued_by.get_full_name() if issue_obj.issued_by else 'Blood Bank Officer',
                'issue_date': issue_obj.issued_datetime.strftime('%Y-%m-%d %H:%M') if issue_obj.issued_datetime else 'N/A',
                'document_title': 'BLOOD BANK ISSUE & CROSSMATCH VERIFICATION SLIP'
            }
        else:
            report_data = {
                'report_type': 'BLOOD_BANK_REPORT',
                'report_id': 'BB-ISSUE-1001',
                'patient_name': 'Eleanor Vance',
                'patient_id': 'MRN-884920',
                'patient_age': 32,
                'patient_gender': 'Female',
                'ward_bed': 'Ward A / Bed 104',
                'referring_doctor': 'Dr. Sarah Khan (Consultant Hematologist)',
                'diagnosis_reason': 'Severe anemia post elective surgery',
                'patient_blood_group': 'O+',
                'urgency_level': 'EMERGENCY',
                'blood_group': 'O+',
                'bag_number': 'BAG-OPOS-20260819-8812',
                'component_type': 'Packed Red Blood Cells (PRBC)',
                'donor_id': 'DONOR-101',
                'donor_name': 'Usman Farooq',
                'donor_age': 31,
                'donor_gender': 'Male',
                'donor_cnic': '35202-1234567-1',
                'donor_hemoglobin': '14.5 g/dL',
                'collection_date': '2026-08-10 09:30',
                'expiry_date': '2026-09-21',
                'screening_results': 'HIV: NEGATIVE | HepB: NEGATIVE | HepC: NEGATIVE | Syphilis: NEGATIVE',
                'crossmatch_result': 'COMPATIBLE & CROSSMATCHED OK',
                'crossmatched_by': 'Duty Hematologist',
                'crossmatch_datetime': '2026-08-19 10:15',
                'quantity_issued': '1 Unit(s)',
                'issued_by': 'Duty Blood Bank Officer',
                'issue_date': '2026-08-19 10:30',
                'document_title': 'BLOOD BANK ISSUE & CROSSMATCH VERIFICATION SLIP'
            }

        try:
            pdf_bytes = build_dynamic_pdf(layout_config, report_data, sample_mode=False)
            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            response['Content-Disposition'] = f'inline; filename="blood_issue_{pk or 1001}.pdf"'
            return response
        except Exception as e:
            return Response({'error': f'PDF generation failed: {str(e)}'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['post'], url_path='upload-logo')
    def upload_logo(self, request):
        """Allows Super Admin to upload hospital logo image for report templates."""
        import os
        import uuid
        from django.conf import settings
        from django.core.files.storage import default_storage

        file_obj = request.FILES.get('logo') or request.FILES.get('file')
        if not file_obj:
            return Response({'error': 'No image file uploaded under field "logo"'}, status=status.HTTP_400_BAD_REQUEST)

        # Validate file size (max 5MB)
        if file_obj.size > 5 * 1024 * 1024:
            return Response({'error': 'File size exceeds 5MB limit.'}, status=status.HTTP_400_BAD_REQUEST)

        # Validate file extension
        ext = os.path.splitext(file_obj.name)[1].lower()
        if ext not in ['.png', '.jpg', '.jpeg', '.svg']:
            return Response({'error': 'Invalid file format. Supported formats: PNG, JPG, JPEG, SVG.'}, status=status.HTTP_400_BAD_REQUEST)

        # Save to media/report_logos/
        filename = f"report_logos/logo_{uuid.uuid4().hex[:8]}{ext}"
        saved_path = default_storage.save(filename, file_obj)

        relative_url = settings.MEDIA_URL + saved_path
        absolute_url = request.build_absolute_uri(relative_url)

        return Response({
            'message': 'Logo uploaded successfully!',
            'logo_url': relative_url,
            'absolute_logo_url': absolute_url
        }, status=status.HTTP_201_CREATED)


class DynamicReportPDFExportView(APIView):
    """
    API for rendering & downloading actual Lab Reports using the active ReportTemplate layout config!
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, report_id):
        from apps.laboratory.models import LabReport

        try:
            report_obj = LabReport.objects.select_related(
                'request_item__request__patient',
                'request_item__request__requested_by',
                'request_item__test',
                'technician',
                'verified_by'
            ).get(id=report_id)
        except Exception:
            # Fallback if ID is dummy or integer
            report_obj = LabReport.objects.first()

        template = ReportTemplate.objects.filter(report_type='LAB_REPORT', is_active=True).first()
        layout_config = template.layout_config if template else get_default_config('LAB_REPORT')

        if report_obj:
            p = report_obj.request_item.request.patient
            test = report_obj.request_item.test
            doc = report_obj.request_item.request.requested_by

            report_data = {
                'report_id': str(report_obj.id)[:8].upper(),
                'sample_id': f"SMP-{str(report_obj.id)[:6].upper()}",
                'patient_name': p.full_name if hasattr(p, 'full_name') else f"{p.first_name} {p.last_name}",
                'patient_id': p.mrn if hasattr(p, 'mrn') else str(p.id)[:8],
                'age_gender': f"{p.age if hasattr(p, 'age') else 35} Y / {p.gender if hasattr(p, 'gender') else 'Male'}",
                'sample_type': test.sample_type if hasattr(test, 'sample_type') else 'Blood',
                'collection_time': str(report_obj.created_at.strftime('%Y-%m-%d %H:%M')),
                'reporting_time': str(report_obj.verified_at.strftime('%Y-%m-%d %H:%M')) if report_obj.verified_at else 'Pending Verification',
                'referred_by': doc.full_name if hasattr(doc, 'full_name') else 'Dr. Attending Physician',
                'test_name': test.name,
                'test_category': test.category.name if hasattr(test, 'category') and test.category else 'General Diagnostics',
                'result_value': report_obj.value,
                'unit': report_obj.unit or test.unit,
                'reference_range': report_obj.reference_range or test.normal_range_male,
                'status_flag': 'ABNORMAL' if report_obj.is_abnormal else 'NORMAL',
                'clinical_notes': report_obj.interpretation or 'No abnormal flags detected.',
                'document_title': 'OFFICIAL LABORATORY DIAGNOSTIC REPORT'
            }
        else:
            report_data = {
                'report_id': 'LAB-DEMO-001',
                'sample_id': 'SMP-883920',
                'patient_name': 'Sample Patient Record',
                'patient_id': 'MRN-100234',
                'age_gender': '42 Y / Male',
                'sample_type': 'Blood',
                'collection_time': '2026-08-18 10:00 AM',
                'reporting_time': '2026-08-18 02:30 PM',
                'referred_by': 'Dr. Consultant Physician',
                'test_name': 'Lipid Profile & Serum Cholesterol',
                'test_category': 'Biochemistry',
                'result_value': '210',
                'unit': 'mg/dL',
                'reference_range': '< 200',
                'status_flag': 'HIGH (Borderline)',
                'clinical_notes': 'Slight elevation in total serum cholesterol. Dietary control advised.',
                'document_title': 'OFFICIAL LABORATORY DIAGNOSTIC REPORT'
            }

        pdf_bytes = build_dynamic_pdf(layout_config, report_data)
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'inline; filename="Lab_Report_{report_id}.pdf"'
        return response


class PrescriptionPDFExportView(APIView):
    """
    API for rendering & downloading official Prescription Slips using active ReportTemplate!
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, rx_id):
        from apps.pharmacy.models import Prescription

        try:
            rx_obj = Prescription.objects.select_related('patient', 'doctor__user').prefetch_related('items__drug').get(id=rx_id)
        except Exception:
            rx_obj = Prescription.objects.select_related('patient', 'doctor__user').prefetch_related('items__drug').first()

        template = ReportTemplate.objects.filter(report_type='PRESCRIPTION', is_active=True).first()
        layout_config = template.layout_config if template else get_default_config('PRESCRIPTION')

        if rx_obj:
            p = rx_obj.patient
            doc = rx_obj.doctor

            med_list = []
            for item in rx_obj.items.all():
                med_list.append({
                    'name': item.drug.name if item.drug else 'Prescribed Drug',
                    'dosage': item.dosage or '1 Tablet',
                    'frequency': item.get_frequency_display() if hasattr(item, 'get_frequency_display') else item.frequency,
                    'duration': f"{item.duration_days} Days",
                    'instructions': item.instructions or 'After meals'
                })

            report_data = {
                'report_type': 'PRESCRIPTION',
                'rx_number': f"RX-{str(rx_obj.id)[:8].upper()}",
                'report_id': f"RX-{str(rx_obj.id)[:8].upper()}",
                'patient_name': p.full_name if hasattr(p, 'full_name') else f"{p.first_name} {p.last_name}",
                'patient_id': p.mrn if hasattr(p, 'mrn') else str(p.id)[:8],
                'age_gender': f"{p.age if hasattr(p, 'age') else 30} Y / {p.gender if hasattr(p, 'gender') else 'Female'}",
                'doctor_name': doc.user.full_name if hasattr(doc, 'user') and hasattr(doc.user, 'full_name') else 'Dr. Attending Consultant',
                'specialization': doc.specialization if hasattr(doc, 'specialization') else 'General Medicine',
                'prescribed_date': str(rx_obj.prescribed_at.strftime('%Y-%m-%d %H:%M')),
                'diagnosis': 'OPD Clinical Evaluation',
                'medicines': med_list,
                'notes': rx_obj.notes or 'Take medicines regularly as instructed. Follow up if symptoms persist.',
                'document_title': 'OFFICIAL PRESCRIPTION SLIP (Rx)'
            }
        else:
            report_data = {
                'report_type': 'PRESCRIPTION',
                'rx_number': 'RX-2026-00891',
                'report_id': 'RX-2026-00891',
                'patient_name': 'Eleanor Vance',
                'patient_id': 'MRN-884920',
                'age_gender': '32 Y / Female',
                'doctor_name': 'Dr. Sarah Khan',
                'specialization': 'Consultant Physician & Cardiologist',
                'prescribed_date': '2026-08-18 11:30 AM',
                'diagnosis': 'Acute Respiratory Infection & Mild Fever',
                'medicines': [
                    {'name': 'Augmentin 625mg Tablet', 'dosage': '1 Tablet', 'frequency': '1-0-1 (BD)', 'duration': '5 Days', 'instructions': 'Take after food with water'},
                    {'name': 'Panadol 500mg Tablet', 'dosage': '1-2 Tablets', 'frequency': '1-1-1 (TDS SOS)', 'duration': '3 Days', 'instructions': 'For fever > 100 F'},
                    {'name': 'Risek 20mg Capsule', 'dosage': '1 Capsule', 'frequency': '1-0-0 (OD)', 'duration': '7 Days', 'instructions': '30 mins before breakfast'},
                ],
                'notes': 'Drink plenty of warm fluids. Avoid cold beverages. Follow up after 5 days.',
                'document_title': 'OFFICIAL PRESCRIPTION SLIP (Rx)'
            }

        pdf_bytes = build_dynamic_pdf(layout_config, report_data)
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'inline; filename="Prescription_{rx_id}.pdf"'
        return response


class InvoicePDFExportView(APIView):
    """
    API for rendering & downloading official Patient Billing Invoices using active ReportTemplate!
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, invoice_id):
        from apps.billing.models import Invoice

        try:
            inv_obj = Invoice.objects.select_related('patient', 'created_by').prefetch_related('items').get(id=invoice_id)
        except Exception:
            inv_obj = Invoice.objects.select_related('patient', 'created_by').prefetch_related('items').first()

        template = ReportTemplate.objects.filter(report_type='INVOICE', is_active=True).first()
        layout_config = template.layout_config if template else get_default_config('INVOICE')

        if inv_obj:
            p = inv_obj.patient
            items_list = []
            for item in inv_obj.items.all():
                cat_name = 'Hospital Medical Service'
                if hasattr(item, 'service_charge') and item.service_charge:
                    cat_name = item.service_charge.get_service_type_display() if hasattr(item.service_charge, 'get_service_type_display') else str(item.service_charge.service_type)
                items_list.append({
                    'category': cat_name,
                    'description': item.description or 'Medical Service Charge',
                    'qty': item.quantity,
                    'price': str(item.unit_price),
                    'total': str(item.total)
                })

            report_data = {
                'report_type': 'INVOICE',
                'report_id': inv_obj.invoice_number,
                'invoice_number': inv_obj.invoice_number,
                'patient_name': p.full_name if hasattr(p, 'full_name') else f"{p.first_name} {p.last_name}",
                'patient_id': p.mrn if hasattr(p, 'mrn') else str(p.id)[:8],
                'invoice_date': str(inv_obj.created_at.strftime('%Y-%m-%d %H:%M')),
                'doctor_name': 'Attending Consultant / Department',
                'line_items': items_list if items_list else [
                    {'category': 'OPD Consultation', 'description': 'OPD Specialist Consultation Fee', 'qty': 1, 'price': '1500.00', 'total': '1500.00'},
                    {'category': 'Laboratory', 'description': 'Complete Blood Count (CBC)', 'qty': 1, 'price': '1200.00', 'total': '1200.00'},
                    {'category': 'Pharmacy', 'description': 'Prescribed Oral Medications (5 Days)', 'qty': 1, 'price': '850.00', 'total': '850.00'}
                ],
                'subtotal': str(inv_obj.subtotal),
                'discount': str(inv_obj.discount_amount),
                'tax': str(inv_obj.tax_amount),
                'total_amount': str(inv_obj.total_amount),
                'paid_amount': str(inv_obj.paid_amount),
                'balance_due': str(inv_obj.balance),
                'payment_status': inv_obj.status.upper(),
                'payment_mode': 'Cash / Credit Card',
                'insurance_covered': '0.00',
                'patient_payable': str(inv_obj.total_amount),
                'document_title': 'PATIENT BILLING INVOICE / RECEIPT'
            }
        else:
            report_data = {
                'report_type': 'INVOICE',
                'report_id': 'INV-2026-889100',
                'invoice_number': 'INV-2026-889100',
                'patient_name': 'Eleanor Vance',
                'patient_id': 'MRN-884920',
                'invoice_date': '2026-08-18 02:45 PM',
                'doctor_name': 'Dr. Sarah Khan (Consultant Physician)',
                'line_items': [
                    {'category': 'Consultation & OPD', 'description': 'OPD Specialist Consultation Fee (Dr. Sarah Khan)', 'qty': 1, 'price': '1500.00', 'total': '1500.00'},
                    {'category': 'Laboratory Diagnostics', 'description': 'Complete Blood Count (CBC) & Serum Glucose', 'qty': 1, 'price': '1200.00', 'total': '1200.00'},
                    {'category': 'Pharmacy Medications', 'description': 'Augmentin 625mg & Panadol 500mg (5 Days)', 'qty': 1, 'price': '850.00', 'total': '850.00'},
                    {'category': 'Radiology & Imaging', 'description': 'Chest X-Ray PA View Digital Scan', 'qty': 1, 'price': '1800.00', 'total': '1800.00'},
                    {'category': 'Inpatient & Ward', 'description': 'Deluxe Room Bed & Nursing Charges (2 Days)', 'qty': 2, 'price': '3500.00', 'total': '7000.00'},
                ],
                'subtotal': '12,350.00',
                'discount': '350.00',
                'tax': '0.00',
                'total_amount': '12,000.00',
                'paid_amount': '12,000.00',
                'balance_due': '0.00',
                'payment_status': 'PAID',
                'payment_mode': 'Health Insurance / Co-Pay',
                'insurance_covered': '8,000.00',
                'patient_payable': '4,000.00',
                'document_title': 'PATIENT BILLING INVOICE / RECEIPT'
            }

        pdf_bytes = build_dynamic_pdf(layout_config, report_data)
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'inline; filename="Invoice_{invoice_id}.pdf"'
        return response


class UniversalReportPDFExportView(APIView):
    """
    Universal API for generating dynamic PDF documents for ANY report type!
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        report_type = request.data.get('report_type', 'LAB_REPORT')
        report_data = request.data.get('report_data', {})

        template = ReportTemplate.objects.filter(report_type=report_type, is_active=True).first()
        layout_config = template.layout_config if template else get_default_config(report_type)

        pdf_bytes = build_dynamic_pdf(layout_config, report_data)
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'inline; filename="{report_type}_document.pdf"'
        return response

