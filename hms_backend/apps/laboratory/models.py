"""
Laboratory Models
"""
from django.db import models
from apps.core.models import BaseModel
from apps.patients.models import Patient
from apps.authentication.models import User


class TestCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = 'test_categories'
        verbose_name_plural = 'test categories'


class LabTest(BaseModel):
    SAMPLE_TYPE_CHOICES = [
        ('blood', 'Blood'), ('urine', 'Urine'), ('stool', 'Stool'),
        ('sputum', 'Sputum'), ('swab', 'Swab'), ('csf', 'CSF'),
        ('tissue', 'Tissue Biopsy'), ('other', 'Other'),
    ]
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=50, unique=True)
    category = models.ForeignKey(TestCategory, on_delete=models.SET_NULL, null=True)
    sample_type = models.CharField(max_length=20, choices=SAMPLE_TYPE_CHOICES)
    normal_range_male = models.CharField(max_length=100, blank=True)
    normal_range_female = models.CharField(max_length=100, blank=True)
    unit = models.CharField(max_length=50, blank=True)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    turnaround_hours = models.PositiveSmallIntegerField(default=24)
    is_active = models.BooleanField(default=True)
    instructions = models.TextField(blank=True, help_text="Patient preparation instructions")
    method = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"{self.code} — {self.name}"

    class Meta:
        db_table = 'lab_tests'


class TestRequest(BaseModel):
    PRIORITY_CHOICES = [
        ('routine', 'Routine'), ('urgent', 'Urgent'), ('stat', 'STAT'),
    ]
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('sample_collected', 'Sample Collected'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='test_requests')
    requested_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='lab_requests')
    appointment = models.ForeignKey(
        'appointments.Appointment', null=True, blank=True, on_delete=models.SET_NULL
    )
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='routine')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    clinical_notes = models.TextField(blank=True)

    class Meta:
        db_table = 'test_requests'
        ordering = ['-created_at']


class TestRequestItem(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'), ('in_progress', 'In Progress'),
        ('completed', 'Completed'), ('cancelled', 'Cancelled'),
    ]
    request = models.ForeignKey(TestRequest, on_delete=models.CASCADE, related_name='items')
    test = models.ForeignKey(LabTest, on_delete=models.CASCADE)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    class Meta:
        db_table = 'test_request_items'


class SampleCollection(models.Model):
    request = models.OneToOneField(TestRequest, on_delete=models.CASCADE, related_name='sample')
    collected_by = models.ForeignKey(User, on_delete=models.CASCADE)
    sample_type = models.CharField(max_length=50)
    collection_time = models.DateTimeField(auto_now_add=True)
    barcode = models.CharField(max_length=50, unique=True)
    container = models.CharField(max_length=100, blank=True)
    volume = models.CharField(max_length=20, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'sample_collections'


class LabReport(BaseModel):
    request_item = models.OneToOneField(TestRequestItem, on_delete=models.CASCADE, related_name='report')
    value = models.CharField(max_length=200)
    unit = models.CharField(max_length=50, blank=True)
    is_abnormal = models.BooleanField(default=False)
    reference_range = models.CharField(max_length=100, blank=True)
    interpretation = models.TextField(blank=True)
    technician = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, related_name='lab_reports'
    )
    verified_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name='verified_reports'
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    report_file = models.FileField(upload_to='lab_reports/', null=True, blank=True)

    class Meta:
        db_table = 'lab_reports'
