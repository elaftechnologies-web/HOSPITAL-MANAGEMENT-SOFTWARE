import uuid
from datetime import timedelta
from django.db import models
from django.utils import timezone
from django.conf import settings
from apps.patients.models import Patient

BLOOD_GROUP_CHOICES = [
    ('A+', 'A+'), ('A-', 'A-'),
    ('B+', 'B+'), ('B-', 'B-'),
    ('O+', 'O+'), ('O-', 'O-'),
    ('AB+', 'AB+'), ('AB-', 'AB-'),
]

COMPONENT_TYPE_CHOICES = [
    ('WHOLE_BLOOD', 'Whole Blood'),
    ('PACKED_RED_CELLS', 'Packed Red Blood Cells (PRBC)'),
    ('FRESH_FROZEN_PLASMA', 'Fresh Frozen Plasma (FFP)'),
    ('PLATELETS', 'Platelets Concentration'),
]

SCREENING_STATUS_CHOICES = [
    ('PENDING', 'Pending Lab Test'),
    ('NEGATIVE', 'Negative (Passed)'),
    ('POSITIVE', 'Positive (Infected / Reactive)'),
]

BAG_STATUS_CHOICES = [
    ('PENDING_SCREENING', 'Pending Lab Screening'),
    ('AVAILABLE', 'Available for Transfusion'),
    ('RESERVED', 'Reserved for Patient'),
    ('ISSUED', 'Issued / Transfused'),
    ('EXPIRED', 'Expired Shelf Life'),
    ('DISCARDED', 'Discarded (Infected/Damaged)'),
]

REQUEST_STATUS_CHOICES = [
    ('REQUESTED', 'Request Submitted'),
    ('CROSS_MATCHING', 'In Cross-Matching'),
    ('APPROVED', 'Approved'),
    ('ISSUED', 'Fulfilled & Issued'),
    ('REJECTED', 'Rejected'),
]

URGENCY_LEVEL_CHOICES = [
    ('ROUTINE', 'Routine Requirement'),
    ('EMERGENCY', 'Urgent / Emergency Transfusion'),
]

CROSSMATCH_RESULT_CHOICES = [
    ('COMPATIBLE', 'Compatible & Crossmatched OK'),
    ('INCOMPATIBLE', 'Incompatible (Unsafe)'),
]


class BloodDonor(models.Model):
    """Model representing a blood donor."""
    full_name = models.CharField(max_length=200)
    age = models.PositiveIntegerField()
    gender = models.CharField(max_length=20, choices=[('Male', 'Male'), ('Female', 'Female'), ('Other', 'Other')])
    cnic = models.CharField(max_length=30, blank=True, null=True, help_text="National Identity Card Number")
    phone = models.CharField(max_length=30)
    blood_group = models.CharField(max_length=10, choices=BLOOD_GROUP_CHOICES)
    hemoglobin_level = models.DecimalField(max_digits=4, decimal_places=1, help_text="g/dL e.g., 13.5")
    last_donation_date = models.DateField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='registered_donors')

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.full_name} ({self.blood_group}) - CNIC: {self.cnic or 'N/A'}"

    @property
    def total_units_donated(self):
        return self.bags.count()

    @property
    def is_eligible_to_donate(self):
        """Eligible if last donation was more than 90 days ago (or first time donor)."""
        if not self.last_donation_date:
            return True
        return (timezone.now().date() - self.last_donation_date).days >= 90


class BloodBag(models.Model):
    """Model representing a specific blood bag unit collected from a donor."""
    donor = models.ForeignKey(BloodDonor, on_delete=models.SET_NULL, null=True, blank=True, related_name='bags')
    bag_id = models.CharField(max_length=50, unique=True, db_index=True)
    blood_group = models.CharField(max_length=10, choices=BLOOD_GROUP_CHOICES)
    component_type = models.CharField(max_length=30, choices=COMPONENT_TYPE_CHOICES, default='PACKED_RED_CELLS')
    collection_date = models.DateTimeField(default=timezone.now)
    expiry_date = models.DateField(blank=True, null=True)
    
    # Lab Screening Results
    hiv_status = models.CharField(max_length=20, choices=SCREENING_STATUS_CHOICES, default='PENDING')
    hepatitis_b_status = models.CharField(max_length=20, choices=SCREENING_STATUS_CHOICES, default='PENDING')
    hepatitis_c_status = models.CharField(max_length=20, choices=SCREENING_STATUS_CHOICES, default='PENDING')
    syphilis_status = models.CharField(max_length=20, choices=SCREENING_STATUS_CHOICES, default='PENDING')

    status = models.CharField(max_length=30, choices=BAG_STATUS_CHOICES, default='PENDING_SCREENING')
    collected_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='collected_bags')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-collection_date']

    def __str__(self):
        return f"{self.bag_id} | {self.blood_group} ({self.get_component_type_display()}) - {self.status}"

    def check_and_update_screening_status(self):
        """Auto-promote status to AVAILABLE if all 4 screening tests are NEGATIVE. Discard if any POSITIVE."""
        screenings = [self.hiv_status, self.hepatitis_b_status, self.hepatitis_c_status, self.syphilis_status]
        if any(s == 'POSITIVE' for s in screenings):
            self.status = 'DISCARDED'
        elif all(s == 'NEGATIVE' for s in screenings):
            if self.status in ['PENDING_SCREENING', 'DISCARDED']:
                self.status = 'AVAILABLE'
        elif any(s == 'PENDING' for s in screenings):
            if self.status == 'AVAILABLE':
                self.status = 'PENDING_SCREENING'

    def save(self, *args, **kwargs):
        # Auto-generate bag_id if not present
        if not self.bag_id:
            grp_code = self.blood_group.replace('+', 'POS').replace('-', 'NEG')
            random_hex = uuid.uuid4().hex[:6].upper()
            self.bag_id = f"BAG-{grp_code}-{timezone.now().strftime('%Y%m%d')}-{random_hex}"

        # Auto-calculate expiry_date based on component shelf life
        if not self.expiry_date:
            coll_date = self.collection_date.date() if isinstance(self.collection_date, timezone.datetime) else self.collection_date
            if self.component_type == 'PLATELETS':
                self.expiry_date = coll_date + timedelta(days=5)
            elif self.component_type == 'WHOLE_BLOOD':
                self.expiry_date = coll_date + timedelta(days=35)
            elif self.component_type == 'PACKED_RED_CELLS':
                self.expiry_date = coll_date + timedelta(days=42)
            elif self.component_type == 'FRESH_FROZEN_PLASMA':
                self.expiry_date = coll_date + timedelta(days=365)
            else:
                self.expiry_date = coll_date + timedelta(days=35)

        # Update screening evaluation
        self.check_and_update_screening_status()
        super().save(*args, **kwargs)


class BloodIssueRequest(models.Model):
    """Request for blood raised by Doctor/Nurse for a patient."""
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='blood_issue_requests')
    patient_blood_group = models.CharField(max_length=10, choices=BLOOD_GROUP_CHOICES)
    ward_bed = models.CharField(max_length=100, blank=True, null=True, help_text="e.g., Ward B / Bed 204")
    referring_doctor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='doctor_blood_requests')
    referring_doctor_name = models.CharField(max_length=150, blank=True, null=True)
    diagnosis_reason = models.TextField(help_text="Reason for blood transfusion")
    component_type_needed = models.CharField(max_length=30, choices=COMPONENT_TYPE_CHOICES, default='PACKED_RED_CELLS')
    quantity_needed = models.PositiveIntegerField(default=1, help_text="Number of units/bags needed")
    urgency_level = models.CharField(max_length=20, choices=URGENCY_LEVEL_CHOICES, default='ROUTINE')
    status = models.CharField(max_length=20, choices=REQUEST_STATUS_CHOICES, default='REQUESTED')
    requested_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='submitted_blood_requests')
    requested_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-requested_at']

    def __str__(self):
        return f"Request #{self.id} for {self.patient.full_name} ({self.patient_blood_group}) - {self.urgency_level}"


class BloodIssue(models.Model):
    """Actual issuance record linking a BloodBag to a BloodIssueRequest."""
    issue_request = models.ForeignKey(BloodIssueRequest, on_delete=models.CASCADE, related_name='issues')
    blood_bag = models.ForeignKey(BloodBag, on_delete=models.CASCADE, related_name='issues')
    crossmatch_result = models.CharField(max_length=20, choices=CROSSMATCH_RESULT_CHOICES, default='COMPATIBLE')
    crossmatched_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='crossmatched_issues')
    crossmatch_datetime = models.DateTimeField(default=timezone.now)
    quantity_issued = models.PositiveIntegerField(default=1)
    issued_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='issued_blood_units')
    issued_datetime = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-issued_datetime']

    def __str__(self):
        return f"Issue #{self.id} | Bag: {self.blood_bag.bag_id} -> Patient: {self.issue_request.patient.full_name}"

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        # Update linked BloodBag status to ISSUED
        if self.crossmatch_result == 'COMPATIBLE':
            self.blood_bag.status = 'ISSUED'
            self.blood_bag.save(update_fields=['status'])
            # Update linked request status to ISSUED
            self.issue_request.status = 'ISSUED'
            self.issue_request.save(update_fields=['status'])
