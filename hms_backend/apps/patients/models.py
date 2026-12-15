"""
Patient Management Models
"""
import uuid
from django.db import models
from django.utils import timezone
from django.core.validators import RegexValidator
from apps.core.models import BaseModel
from apps.authentication.models import User


phone_validator = RegexValidator(
    regex=r'^\+?1?\d{9,15}$',
    message="Phone number must be entered in the format: '+923001234567'. Up to 15 digits allowed."
)


def generate_mrn():
    """Generate a unique Medical Record Number."""
    from django.conf import settings
    prefix = settings.HMS_SETTINGS.get('MRN_PREFIX', 'MRN')
    unique_id = str(uuid.uuid4().int)[:8].zfill(8)
    return f"{prefix}-{unique_id}"


class Patient(BaseModel):
    GENDER_CHOICES = [('M', 'Male'), ('F', 'Female'), ('O', 'Other')]
    BLOOD_GROUP_CHOICES = [
        ('A+', 'A+'), ('A-', 'A-'), ('B+', 'B+'), ('B-', 'B-'),
        ('AB+', 'AB+'), ('AB-', 'AB-'), ('O+', 'O+'), ('O-', 'O-'),
    ]
    MARITAL_STATUS_CHOICES = [
        ('single', 'Single'), ('married', 'Married'),
        ('divorced', 'Divorced'), ('widowed', 'Widowed'),
    ]

    # Linked user account (optional)
    user = models.OneToOneField(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='patient_profile')

    # Medical Record Number
    mrn = models.CharField(max_length=20, unique=True, default=generate_mrn, editable=False)

    # Personal Information
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    dob = models.DateField()
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES)
    blood_group = models.CharField(max_length=5, choices=BLOOD_GROUP_CHOICES, blank=True)
    marital_status = models.CharField(max_length=10, choices=MARITAL_STATUS_CHOICES, blank=True)
    nationality = models.CharField(max_length=50, default='Pakistani')

    # Identity
    cnic = models.CharField(max_length=15, blank=True, db_index=True,
                            help_text="XXXXX-XXXXXXX-X format")
    passport_no = models.CharField(max_length=20, blank=True)

    # Contact
    phone = models.CharField(max_length=20, validators=[phone_validator])
    alternate_phone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    address = models.TextField()
    city = models.CharField(max_length=100, blank=True)
    province = models.CharField(max_length=100, blank=True)

    # Medical basics
    known_allergies = models.TextField(blank=True)
    chronic_conditions_summary = models.TextField(blank=True)

    # Registration
    registered_by = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL,
        related_name='registered_patients'
    )
    photo = models.ImageField(upload_to='patient_photos/', null=True, blank=True)
    is_vip = models.BooleanField(default=False)

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

    @property
    def age(self):
        from django.utils import timezone
        today = timezone.now().date()
        return today.year - self.dob.year - (
            (today.month, today.day) < (self.dob.month, self.dob.day)
        )

    def __str__(self):
        return f"{self.mrn} — {self.full_name}"

    class Meta:
        db_table = 'patients'
        indexes = [
            models.Index(fields=['mrn']),
            models.Index(fields=['cnic']),
            models.Index(fields=['phone']),
            models.Index(fields=['first_name', 'last_name']),
        ]


class EmergencyContact(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='emergency_contacts')
    name = models.CharField(max_length=150)
    relation = models.CharField(max_length=50)
    phone = models.CharField(max_length=20, validators=[phone_validator])
    is_primary = models.BooleanField(default=False)

    class Meta:
        db_table = 'emergency_contacts'


class MedicalRecord(BaseModel):
    """Electronic Medical Record — one per visit/encounter."""
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='medical_records')
    appointment = models.OneToOneField(
        'appointments.Appointment', null=True, blank=True, on_delete=models.SET_NULL
    )
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    chief_complaint = models.TextField()
    history_of_present_illness = models.TextField(blank=True)
    physical_examination = models.TextField(blank=True)
    diagnosis = models.TextField()
    diagnosis_icd10_codes = models.JSONField(default=list, blank=True)
    treatment_plan = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    follow_up_required = models.BooleanField(default=False)
    follow_up_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'medical_records'
        ordering = ['-created_at']


class Allergy(models.Model):
    SEVERITY_CHOICES = [('mild', 'Mild'), ('moderate', 'Moderate'), ('severe', 'Severe')]

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='allergies')
    allergen = models.CharField(max_length=200)
    allergen_type = models.CharField(max_length=50, blank=True, help_text="Drug, Food, Environmental, etc.")
    reaction = models.TextField()
    severity = models.CharField(max_length=10, choices=SEVERITY_CHOICES, default='moderate')
    is_active = models.BooleanField(default=True)
    noted_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'allergies'


class Vitals(BaseModel):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='vitals')
    recorded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    appointment = models.ForeignKey(
        'appointments.Appointment', null=True, blank=True, on_delete=models.SET_NULL
    )

    bp_systolic = models.PositiveSmallIntegerField(null=True, blank=True, help_text="mmHg")
    bp_diastolic = models.PositiveSmallIntegerField(null=True, blank=True, help_text="mmHg")
    pulse = models.PositiveSmallIntegerField(null=True, blank=True, help_text="bpm")
    respiratory_rate = models.PositiveSmallIntegerField(null=True, blank=True, help_text="breaths/min")
    temperature = models.DecimalField(max_digits=4, decimal_places=1, null=True, blank=True, help_text="°C")
    spo2 = models.PositiveSmallIntegerField(null=True, blank=True, help_text="%")
    weight = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="kg")
    height = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="cm")
    blood_glucose = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="mg/dL")
    notes = models.TextField(blank=True)

    @property
    def bmi(self):
        if self.weight and self.height:
            height_m = float(self.height) / 100
            return round(float(self.weight) / (height_m ** 2), 1)
        return None

    class Meta:
        db_table = 'vitals'
        ordering = ['-created_at']


class ChronicCondition(models.Model):
    STATUS_CHOICES = [('active', 'Active'), ('controlled', 'Controlled'), ('resolved', 'Resolved')]

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='chronic_conditions')
    condition_name = models.CharField(max_length=200)
    icd10_code = models.CharField(max_length=10, blank=True)
    diagnosed_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default='active')
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'chronic_conditions'


def generate_visit_number():
    unique_id = str(uuid.uuid4().int)[:8].zfill(8)
    return f"VST-{unique_id}"


class PatientVisit(BaseModel):
    VISIT_TYPE_CHOICES = [
        ('opd', 'OPD Visit'),
        ('emergency', 'Emergency Triage'),
        ('ipd', 'Direct IPD Admission'),
    ]

    TRIAGE_CHOICES = [
        ('red', 'Critical (Red)'),
        ('yellow', 'Urgent (Yellow)'),
        ('green', 'Non-Urgent (Green)'),
    ]

    STATUS_CHOICES = [
        # Stage 1: Reception / ER Arrival
        ('CHECKED_IN', 'Checked In (Waiting for Doctor)'),
        ('TRIAGED', 'ER Triaged (Queued for ER Doctor)'),

        # Stage 2: Doctor Consultation
        ('WITH_DOCTOR', 'With Doctor'),

        # Stage 3: Diagnostics & Dispensing
        ('PHARMACY_PENDING', 'Pharmacy Pending'),
        ('PHARMACY_DISPENSED', 'Medicine Dispensed'),
        ('LAB_PENDING', 'Lab Requested'),
        ('LAB_SAMPLE_COLLECTED', 'Lab Sample Collected'),
        ('LAB_IN_PROGRESS', 'Lab Testing In Progress'),
        ('LAB_COMPLETED', 'Lab Completed'),
        ('RADIOLOGY_PENDING', 'Radiology Requested'),
        ('RADIOLOGY_COMPLETED', 'Radiology Scan Completed'),
        ('MULTI_DEPT_PENDING', 'Multi-Department Orders Pending'),

        # Stage 4: IPD Admission
        ('ADMISSION_REQUIRED', 'Admission Required'),
        ('IPD_ADMITTED', 'Admitted in Ward'),

        # Stage 5: Operation Theatre
        ('OT_REQUIRED', 'Surgery Required'),
        ('OT_SCHEDULED', 'OT Scheduled'),
        ('OT_IN_PROGRESS', 'Surgery In Progress'),
        ('OT_COMPLETED', 'Surgery Completed'),

        # Stage 6: Discharge & Final Slip
        ('DISCHARGE_APPROVED', 'IPD Discharge Approved'),
        ('DISCHARGED', 'IPD Discharged & Billed'),
        ('READY_TO_PRINT', 'Ready to Print (OPD Final Slip)'),
        ('COMPLETED', 'Visit Completed (Slip Printed)'),
    ]

    visit_number = models.CharField(max_length=30, unique=True, default=generate_visit_number, editable=False, db_index=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='visits')
    doctor = models.ForeignKey('staff.Staff', on_delete=models.CASCADE, related_name='assigned_visits')
    department = models.ForeignKey('staff.Department', null=True, blank=True, on_delete=models.SET_NULL, related_name='visits')
    appointment = models.ForeignKey(
        'appointments.Appointment', null=True, blank=True, on_delete=models.SET_NULL, related_name='visits'
    )

    visit_type = models.CharField(max_length=15, choices=VISIT_TYPE_CHOICES, default='opd')
    triage_level = models.CharField(max_length=10, choices=TRIAGE_CHOICES, null=True, blank=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='CHECKED_IN', db_index=True)

    chief_complaint = models.TextField(blank=True)
    diagnosis_notes = models.TextField(blank=True)

    # Linked Clinical & Diagnostic Objects
    medical_record = models.ForeignKey(
        'patients.MedicalRecord', null=True, blank=True, on_delete=models.SET_NULL, related_name='visits'
    )
    prescription = models.ForeignKey(
        'pharmacy.Prescription', null=True, blank=True, on_delete=models.SET_NULL, related_name='visits'
    )
    lab_request = models.ForeignKey(
        'laboratory.TestRequest', null=True, blank=True, on_delete=models.SET_NULL, related_name='visits'
    )
    admission = models.ForeignKey(
        'inpatient.Admission', null=True, blank=True, on_delete=models.SET_NULL, related_name='visits'
    )
    invoice = models.ForeignKey(
        'billing.Invoice', null=True, blank=True, on_delete=models.SET_NULL, related_name='visits'
    )

    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    # Operational Timestamps & Staff Audit
    checked_in_at = models.DateTimeField(default=timezone.now)
    checked_in_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='checked_in_visits')
    consulted_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    printed_at = models.DateTimeField(null=True, blank=True)
    printed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='printed_slips')

    def log_status_change(self, new_status, user=None, notes=''):
        old_status = self.status
        self.status = new_status
        if new_status == 'COMPLETED':
            from django.utils import timezone
            self.completed_at = timezone.now()
        self.save(update_fields=['status', 'completed_at', 'updated_at'])

        role_obj = user.get_primary_role() if (user and hasattr(user, 'get_primary_role')) else None
        user_role = role_obj.name if role_obj else ''
        PatientVisitLog.objects.create(
            visit=self,
            from_status=old_status,
            to_status=new_status,
            performed_by=user,
            user_role=user_role,
            notes=notes
        )

    def check_and_update_cascade_status(self, user=None):
        """Auto-check if all pending department tasks for this visit are done."""
        if self.status in ('COMPLETED', 'DISCHARGED', 'IPD_ADMITTED'):
            return self.status

        lab_done = True
        rx_done = True

        if self.lab_request:
            lab_done = (self.lab_request.status == 'completed')

        if self.prescription:
            rx_done = (self.prescription.status == 'dispensed')

        if lab_done and rx_done and self.status not in ('READY_TO_PRINT', 'COMPLETED'):
            self.log_status_change('READY_TO_PRINT', user=user, notes="All requested department tasks completed. Ready for Reception print.")

        return self.status

    def __str__(self):
        return f"{self.visit_number} — {self.patient.full_name} ({self.get_status_display()})"

    class Meta:
        db_table = 'patient_visits'
        ordering = ['-created_at']


class PatientVisitLog(models.Model):
    visit = models.ForeignKey(PatientVisit, on_delete=models.CASCADE, related_name='status_logs')
    from_status = models.CharField(max_length=30)
    to_status = models.CharField(max_length=30)
    performed_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    user_role = models.CharField(max_length=50, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'patient_visit_logs'
        ordering = ['-timestamp']


class PatientDocument(BaseModel):
    CATEGORY_CHOICES = [
        ('consent_form', 'Consent Form'),
        ('lab_report', 'Lab Report'),
        ('radiology_film', 'Radiology Film / Scan'),
        ('prescription', 'Prescription'),
        ('id_insurance', 'ID & Insurance Document'),
        ('discharge_summary', 'Discharge Summary'),
        ('other', 'Other Document'),
    ]

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='documents')
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default='other', db_index=True)
    file = models.FileField(upload_to='patient_documents/%Y/%m/')
    file_type = models.CharField(max_length=20, blank=True)
    file_size_bytes = models.PositiveIntegerField(default=0)
    uploaded_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='uploaded_documents')
    notes = models.TextField(blank=True)
    is_confidential = models.BooleanField(default=False)

    class Meta:
        db_table = 'patient_documents'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} — {self.patient.full_name} ({self.get_category_display()})"

