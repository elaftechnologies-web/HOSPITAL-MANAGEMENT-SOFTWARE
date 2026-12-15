"""
Inpatient / Ward Management Models
"""
from django.db import models
from apps.core.models import BaseModel
from apps.patients.models import Patient
from apps.staff.models import Staff, Department
from apps.authentication.models import User


class Ward(BaseModel):
    WARD_TYPE_CHOICES = [
        ('general', 'General Ward'), ('private', 'Private Room'),
        ('semi_private', 'Semi-Private'), ('icu', 'ICU'),
        ('hdu', 'HDU'), ('paediatric', 'Paediatric'),
        ('maternity', 'Maternity'), ('surgical', 'Surgical'),
        ('emergency', 'Emergency'),
    ]
    name = models.CharField(max_length=150, unique=True)
    ward_type = models.CharField(max_length=20, choices=WARD_TYPE_CHOICES)
    floor = models.CharField(max_length=20)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name='wards')
    total_beds = models.PositiveSmallIntegerField()
    charge_per_day = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.ward_type})"

    @property
    def available_beds_count(self):
        return self.beds.filter(status='available').count()

    class Meta:
        db_table = 'wards'


class Bed(models.Model):
    STATUS_CHOICES = [
        ('available', 'Available'), ('occupied', 'Occupied'),
        ('maintenance', 'Under Maintenance'), ('reserved', 'Reserved'),
    ]
    ward = models.ForeignKey(Ward, on_delete=models.CASCADE, related_name='beds')
    bed_number = models.CharField(max_length=20)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='available')
    features = models.JSONField(default=dict, blank=True, help_text="ventilator, oxygen, cardiac_monitor")

    def __str__(self):
        return f"Bed {self.bed_number} — {self.ward.name}"

    class Meta:
        db_table = 'beds'
        unique_together = ['ward', 'bed_number']


class Admission(BaseModel):
    STATUS_CHOICES = [
        ('active', 'Active'), ('discharged', 'Discharged'), ('transferred', 'Transferred'),
    ]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='admissions')
    bed = models.ForeignKey(Bed, on_delete=models.SET_NULL, null=True)
    attending_doctor = models.ForeignKey(Staff, on_delete=models.SET_NULL, null=True)
    admitted_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='admissions_created')

    admission_date = models.DateTimeField()
    expected_discharge = models.DateField(null=True, blank=True)
    actual_discharge = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    diagnosis_on_admission = models.TextField()
    admission_notes = models.TextField(blank=True)

    @property
    def days_admitted(self):
        from django.utils import timezone
        end = self.actual_discharge or timezone.now()
        return (end - self.admission_date).days + 1

    class Meta:
        db_table = 'admissions'
        ordering = ['-admission_date']


class ICURecord(BaseModel):
    admission = models.ForeignKey(Admission, on_delete=models.CASCADE, related_name='icu_records')
    ventilator_required = models.BooleanField(default=False)
    drip_type = models.CharField(max_length=100, blank=True)
    gcs_score = models.PositiveSmallIntegerField(null=True, blank=True, help_text="Glasgow Coma Scale (3-15)")
    monitoring_params = models.JSONField(default=dict, help_text="Custom vitals monitoring params")
    nursing_notes = models.TextField(blank=True)
    recorded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    class Meta:
        db_table = 'icu_records'
        ordering = ['-created_at']


class DischargeSummary(BaseModel):
    admission = models.OneToOneField(Admission, on_delete=models.CASCADE, related_name='discharge_summary')
    discharge_diagnosis = models.TextField()
    treatment_given = models.TextField()
    discharge_instructions = models.TextField()
    medications_at_discharge = models.TextField(blank=True)
    follow_up_date = models.DateField(null=True, blank=True)
    follow_up_doctor = models.ForeignKey(Staff, on_delete=models.SET_NULL, null=True, blank=True)
    condition_at_discharge = models.CharField(max_length=100, blank=True)
    pdf_file = models.FileField(upload_to='discharge_summaries/', null=True, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    class Meta:
        db_table = 'discharge_summaries'


class WardTransfer(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE)
    from_bed = models.ForeignKey(Bed, on_delete=models.SET_NULL, null=True, related_name='transfers_out')
    to_bed = models.ForeignKey(Bed, on_delete=models.SET_NULL, null=True, related_name='transfers_in')
    reason = models.TextField()
    transferred_at = models.DateTimeField(auto_now_add=True)
    transferred_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    class Meta:
        db_table = 'ward_transfers'


# ─── Operation Theatre (OT) & Surgical Consumables Models ─────────────────────

class OperationTheatre(BaseModel):
    name = models.CharField(max_length=150, unique=True)
    code = models.CharField(max_length=30, unique=True)
    floor = models.CharField(max_length=50)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.code} — {self.name}"

    class Meta:
        db_table = 'operation_theatres'
        ordering = ['name']


class OTSurgery(BaseModel):
    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='surgeries')
    admission = models.ForeignKey(Admission, on_delete=models.SET_NULL, null=True, blank=True, related_name='surgeries')
    ot_room = models.ForeignKey(OperationTheatre, on_delete=models.SET_NULL, null=True, related_name='surgeries')
    lead_surgeon = models.ForeignKey(Staff, on_delete=models.SET_NULL, null=True, related_name='lead_surgeries')
    anesthetist = models.ForeignKey(Staff, on_delete=models.SET_NULL, null=True, blank=True, related_name='anesthetic_surgeries')
    procedure_name = models.CharField(max_length=250)
    scheduled_date = models.DateTimeField()
    start_time = models.DateTimeField(null=True, blank=True)
    end_time = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    surgery_notes = models.TextField(blank=True)
    total_consumable_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    def __str__(self):
        return f"{self.procedure_name} — {self.patient.full_name} ({self.status})"

    class Meta:
        db_table = 'ot_surgeries'
        ordering = ['-scheduled_date']


class OTSurgeryConsumable(BaseModel):
    """
    Consumables used during an OT surgery.
    Links directly to Inventory Item, deducts stock, logs StockMovement,
    and updates Patient Invoice.
    """
    surgery = models.ForeignKey(OTSurgery, on_delete=models.CASCADE, related_name='consumables')
    item = models.ForeignKey('inventory.Item', on_delete=models.CASCADE, related_name='ot_usages')
    quantity_used = models.PositiveIntegerField()
    unit_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    recorded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'ot_surgery_consumables'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.item.name} (x{self.quantity_used}) — {self.surgery.procedure_name}"

