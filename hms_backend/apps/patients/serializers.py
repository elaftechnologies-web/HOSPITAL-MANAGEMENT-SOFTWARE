"""
Patient Serializers
"""
from rest_framework import serializers
from .models import (
    Patient, EmergencyContact, MedicalRecord, Allergy, Vitals,
    ChronicCondition, PatientVisit, PatientVisitLog, PatientDocument
)
from apps.staff.models import Staff, Department
from apps.pharmacy.models import Drug, Prescription, PrescriptionItem
from apps.laboratory.models import LabTest, TestRequest, TestRequestItem, LabReport


class EmergencyContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmergencyContact
        fields = ['id', 'name', 'relation', 'phone', 'is_primary']


class AllergySerializer(serializers.ModelSerializer):
    class Meta:
        model = Allergy
        fields = ['id', 'allergen', 'allergen_type', 'reaction', 'severity', 'is_active', 'noted_date']


class ChronicConditionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChronicCondition
        fields = ['id', 'condition_name', 'icd10_code', 'diagnosed_date', 'status', 'notes']


class VitalsSerializer(serializers.ModelSerializer):
    bmi = serializers.ReadOnlyField()
    recorded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Vitals
        fields = [
            'id', 'bp_systolic', 'bp_diastolic', 'pulse', 'respiratory_rate',
            'temperature', 'spo2', 'weight', 'height', 'bmi', 'blood_glucose',
            'notes', 'recorded_by_name', 'created_at'
        ]
        read_only_fields = ['id', 'created_at', 'bmi']

    def get_recorded_by_name(self, obj):
        if obj.recorded_by:
            return obj.recorded_by.full_name
        return None

    def create(self, validated_data):
        validated_data['recorded_by'] = self.context['request'].user
        return super().create(validated_data)


class MedicalRecordSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = MedicalRecord
        fields = [
            'id', 'appointment', 'chief_complaint', 'history_of_present_illness',
            'physical_examination', 'diagnosis', 'diagnosis_icd10_codes',
            'treatment_plan', 'notes', 'follow_up_required', 'follow_up_date',
            'created_by_name', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.full_name
        return None

    def create(self, validated_data):
        validated_data['created_by'] = self.context['request'].user
        return super().create(validated_data)


class PatientListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views."""
    full_name = serializers.ReadOnlyField()
    age = serializers.ReadOnlyField()

    class Meta:
        model = Patient
        fields = [
            'id', 'mrn', 'full_name', 'age', 'gender', 'blood_group',
            'phone', 'city', 'is_vip', 'created_at',
        ]


class PatientDetailSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()
    age = serializers.ReadOnlyField()
    emergency_contacts = EmergencyContactSerializer(many=True, read_only=True)
    allergies = AllergySerializer(many=True, read_only=True)
    chronic_conditions = ChronicConditionSerializer(many=True, read_only=True)
    latest_vitals = serializers.SerializerMethodField()

    class Meta:
        model = Patient
        fields = [
            'id', 'mrn', 'first_name', 'last_name', 'full_name', 'dob', 'age',
            'gender', 'blood_group', 'marital_status', 'nationality',
            'cnic', 'passport_no', 'phone', 'alternate_phone', 'email',
            'address', 'city', 'province', 'known_allergies',
            'chronic_conditions_summary', 'is_vip', 'photo',
            'emergency_contacts', 'allergies', 'chronic_conditions',
            'latest_vitals', 'created_at',
        ]
        read_only_fields = ['id', 'mrn', 'created_at']

    def get_latest_vitals(self, obj):
        vitals = obj.vitals.first()
        if vitals:
            return VitalsSerializer(vitals).data
        return None


class PatientCreateSerializer(serializers.ModelSerializer):
    emergency_contacts = EmergencyContactSerializer(many=True, required=False)

    class Meta:
        model = Patient
        fields = [
            'first_name', 'last_name', 'dob', 'gender', 'blood_group',
            'marital_status', 'nationality', 'cnic', 'phone', 'alternate_phone',
            'email', 'address', 'city', 'province', 'emergency_contacts',
        ]

    def create(self, validated_data):
        emergency_contacts_data = validated_data.pop('emergency_contacts', [])
        validated_data['registered_by'] = self.context['request'].user
        patient = Patient.objects.create(**validated_data)
        for contact_data in emergency_contacts_data:
            EmergencyContact.objects.create(patient=patient, **contact_data)
        return patient


# ==========================================
# PATIENT VISIT WORKFLOW SERIALIZERS
# ==========================================

class PatientVisitLogSerializer(serializers.ModelSerializer):
    performed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = PatientVisitLog
        fields = ['id', 'from_status', 'to_status', 'performed_by_name', 'user_role', 'timestamp', 'notes']

    def get_performed_by_name(self, obj):
        return obj.performed_by.full_name if obj.performed_by else 'System'


class PatientVisitSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    patient_cnic = serializers.ReadOnlyField(source='patient.cnic')
    patient_phone = serializers.ReadOnlyField(source='patient.phone')
    patient_age = serializers.ReadOnlyField(source='patient.age')
    patient_gender = serializers.ReadOnlyField(source='patient.gender')

    doctor_name = serializers.SerializerMethodField()
    doctor_designation = serializers.ReadOnlyField(source='doctor.designation')
    department_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    visit_type_display = serializers.CharField(source='get_visit_type_display', read_only=True)
    triage_display = serializers.CharField(source='get_triage_level_display', read_only=True)
    checked_in_by_name = serializers.SerializerMethodField()
    printed_by_name = serializers.SerializerMethodField()

    prescription_items = serializers.SerializerMethodField()
    lab_tests = serializers.SerializerMethodField()
    status_logs = PatientVisitLogSerializer(many=True, read_only=True)

    class Meta:
        model = PatientVisit
        fields = [
            'id', 'visit_number', 'patient', 'patient_name', 'patient_mrn',
            'patient_cnic', 'patient_phone', 'patient_age', 'patient_gender',
            'doctor', 'doctor_name', 'doctor_designation', 'department',
            'department_name', 'visit_type', 'visit_type_display', 'triage_level',
            'triage_display', 'status', 'status_display', 'chief_complaint',
            'diagnosis_notes', 'prescription', 'prescription_items',
            'lab_request', 'lab_tests', 'admission', 'invoice', 'consultation_fee',
            'checked_in_by_name', 'printed_by_name', 'checked_in_at', 'created_at',
            'consulted_at', 'printed_at', 'status_logs'
        ]

    def get_doctor_name(self, obj):
        return f"Dr. {obj.doctor.user.full_name}" if obj.doctor and obj.doctor.user else "N/A"

    def get_department_name(self, obj):
        if obj.department:
            return obj.department.name
        if obj.doctor and obj.doctor.department:
            return obj.doctor.department.name
        return "General"

    def get_checked_in_by_name(self, obj):
        return obj.checked_in_by.full_name if obj.checked_in_by else None

    def get_printed_by_name(self, obj):
        return obj.printed_by.full_name if obj.printed_by else None

    def get_prescription_items(self, obj):
        if not obj.prescription:
            return []
        items = obj.prescription.items.select_related('drug').all()
        return [
            {
                'id': item.id,
                'drug_name': item.drug.name,
                'generic_name': item.drug.generic_name,
                'dosage': item.dosage,
                'frequency': item.get_frequency_display(),
                'duration_days': item.duration_days,
                'quantity': item.quantity_prescribed,
                'instructions': item.instructions,
                'is_dispensed': item.is_dispensed,
            }
            for item in items
        ]

    def get_lab_tests(self, obj):
        if not obj.lab_request:
            return []
        items = obj.lab_request.items.select_related('test').all()
        result_list = []
        for item in items:
            report_data = None
            if hasattr(item, 'report'):
                r = item.report
                report_data = {
                    'value': r.value,
                    'unit': r.unit,
                    'reference_range': r.reference_range,
                    'is_abnormal': r.is_abnormal,
                    'interpretation': r.interpretation
                }
            result_list.append({
                'id': item.id,
                'test_id': item.test.id,
                'test_code': item.test.code,
                'test_name': item.test.name,
                'price': float(item.test.price),
                'status': item.status,
                'report': report_data
            })
        return result_list


class PatientVisitCheckInSerializer(serializers.Serializer):
    patient_id = serializers.UUIDField(required=False)
    new_patient = PatientCreateSerializer(required=False)
    doctor_id = serializers.UUIDField(required=True)
    department_id = serializers.IntegerField(required=False)
    chief_complaint = serializers.CharField(required=False, allow_blank=True)
    consultation_fee = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, default=0)

    def validate(self, data):
        if not data.get('patient_id') and not data.get('new_patient'):
            raise serializers.ValidationError("Either existing patient_id or new_patient details must be provided.")
        return data


class EmergencyTriageSerializer(serializers.Serializer):
    patient_id = serializers.UUIDField(required=False)
    quick_patient = serializers.DictField(required=False, help_text="first_name, gender, phone")
    triage_level = serializers.ChoiceField(choices=['red', 'yellow', 'green'], default='red')
    chief_complaint = serializers.CharField(required=False, allow_blank=True, default="Emergency Triage")
    doctor_id = serializers.UUIDField(required=False)


class PrescriptionItemInputSerializer(serializers.Serializer):
    drug_id = serializers.UUIDField(required=True)
    dosage = serializers.CharField(max_length=50, default='1 tablet')
    frequency = serializers.CharField(max_length=20, default='bd')
    duration_days = serializers.IntegerField(default=5)
    instructions = serializers.CharField(max_length=200, required=False, allow_blank=True)


class DoctorConsultationSubmitSerializer(serializers.Serializer):
    diagnosis_notes = serializers.CharField(required=True)
    medicines = PrescriptionItemInputSerializer(many=True, required=False, default=list)
    lab_test_ids = serializers.ListField(
        child=serializers.IntegerField(), required=False, default=list
    )
    order_radiology = serializers.BooleanField(default=False)
    radiology_scan_type = serializers.CharField(required=False, allow_blank=True)
    admit_to_ipd = serializers.BooleanField(default=False)
    ipd_notes = serializers.CharField(required=False, allow_blank=True)
    schedule_ot = serializers.BooleanField(default=False)
    ot_procedure = serializers.CharField(required=False, allow_blank=True)
    priority = serializers.CharField(default='routine')


class PatientDocumentSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = PatientDocument
        fields = [
            'id', 'patient', 'title', 'category', 'category_display', 'file', 'file_url',
            'file_type', 'file_size_bytes', 'uploaded_by', 'uploaded_by_name', 'notes',
            'is_confidential', 'created_at'
        ]
        read_only_fields = ['id', 'uploaded_by', 'created_at', 'file_type', 'file_size_bytes']

    def get_uploaded_by_name(self, obj):
        return obj.uploaded_by.full_name if obj.uploaded_by else 'System'

    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.file.url)
            return obj.file.url
        return None




