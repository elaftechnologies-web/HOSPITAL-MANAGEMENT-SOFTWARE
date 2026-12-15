"""
Staff & Department Models
"""
import uuid
from django.db import models
from django.utils import timezone
from apps.core.models import BaseModel
from apps.authentication.models import User


class Department(models.Model):
    name = models.CharField(max_length=150, unique=True)
    code = models.CharField(max_length=20, unique=True)
    description = models.TextField(blank=True)
    floor = models.CharField(max_length=20, blank=True)
    phone_extension = models.CharField(max_length=10, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = 'departments'
        ordering = ['name']


class Specialization(models.Model):
    name = models.CharField(max_length=150, unique=True)
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = 'specializations'


class Staff(BaseModel):
    DESIGNATION_CHOICES = [
        ('consultant', 'Consultant'),
        ('specialist', 'Specialist'),
        ('resident', 'Resident Doctor'),
        ('intern', 'Intern'),
        ('head_nurse', 'Head Nurse'),
        ('nurse', 'Nurse'),
        ('receptionist', 'Receptionist'),
        ('pharmacist', 'Pharmacist'),
        ('lab_tech', 'Lab Technician'),
        ('radiologist', 'Radiologist'),
        ('admin', 'Administrator'),
        ('hr', 'HR Officer'),
        ('accountant', 'Accountant'),
        ('other', 'Other'),
    ]
    EMPLOYMENT_TYPE = [
        ('full_time', 'Full Time'),
        ('part_time', 'Part Time'),
        ('visiting', 'Visiting'),
        ('contract', 'Contract'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='staff_profile')
    employee_id = models.CharField(max_length=20, unique=True)
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, related_name='staff')
    designation = models.CharField(max_length=50, choices=DESIGNATION_CHOICES)
    specialization = models.ForeignKey(Specialization, on_delete=models.SET_NULL, null=True, blank=True)
    qualification = models.CharField(max_length=200)
    experience_years = models.PositiveSmallIntegerField(default=0)
    license_no = models.CharField(max_length=50, blank=True)
    pmdc_no = models.CharField(max_length=50, blank=True, help_text="PMDC registration number")
    employment_type = models.CharField(max_length=20, choices=EMPLOYMENT_TYPE, default='full_time')
    joining_date = models.DateField()
    office_phone = models.CharField(max_length=20, blank=True)
    blood_group = models.CharField(max_length=10, default='O+')
    qr_token = models.UUIDField(default=uuid.uuid4, null=True, blank=True, db_index=True)
    is_active = models.BooleanField(default=True)
    bio = models.TextField(blank=True)
    signature_image = models.ImageField(upload_to='staff_signatures/', null=True, blank=True)

    def __str__(self):
        return f"{self.employee_id} — {self.user.full_name}"

    class Meta:
        db_table = 'staff'
        verbose_name_plural = 'staff'


class DoctorFee(models.Model):
    doctor = models.OneToOneField(Staff, on_delete=models.CASCADE, related_name='fee_structure')
    consultation_fee = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    followup_fee = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    emergency_fee = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    effective_date = models.DateField(auto_now_add=True)

    class Meta:
        db_table = 'doctor_fees'


class Shift(models.Model):
    SHIFT_CHOICES = [
        ('morning', 'Morning'),
        ('evening', 'Evening'),
        ('night', 'Night'),
        ('split', 'Split'),
    ]
    name = models.CharField(max_length=50, choices=SHIFT_CHOICES, unique=True)
    start_time = models.TimeField()
    end_time = models.TimeField()

    def __str__(self):
        return f"{self.name} ({self.start_time} - {self.end_time})"

    class Meta:
        db_table = 'shifts'


class DutyRoster(BaseModel):
    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'), ('present', 'Present'),
        ('absent', 'Absent'), ('leave', 'On Leave'),
    ]
    staff = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='duty_roster')
    shift = models.ForeignKey(Shift, on_delete=models.CASCADE)
    department = models.ForeignKey(Department, on_delete=models.CASCADE)
    date = models.DateField(db_index=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'duty_roster'
        unique_together = ['staff', 'date', 'shift']
        indexes = [models.Index(fields=['date', 'department'])]


class DoctorSchedule(models.Model):
    DAY_CHOICES = [
        (0, 'Monday'), (1, 'Tuesday'), (2, 'Wednesday'), (3, 'Thursday'),
        (4, 'Friday'), (5, 'Saturday'), (6, 'Sunday'),
    ]
    doctor = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='schedules')
    day_of_week = models.IntegerField(choices=DAY_CHOICES)
    start_time = models.TimeField()
    end_time = models.TimeField()
    slot_duration_mins = models.PositiveSmallIntegerField(default=15)
    max_patients = models.PositiveSmallIntegerField(default=20)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'doctor_schedules'
        unique_together = ['doctor', 'day_of_week']


class StaffAttendance(BaseModel):
    STATUS_CHOICES = [
        ('present', 'Present'),
        ('absent', 'Absent'),
        ('late', 'Late'),
        ('half_day', 'Half Day'),
        ('on_leave', 'On Leave'),
    ]
    METHOD_CHOICES = [
        ('qr_scan', 'QR Scan'),
        ('manual', 'Manual Override'),
    ]

    staff = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='attendances')
    date = models.DateField(default=timezone.now, db_index=True)
    check_in = models.DateTimeField(null=True, blank=True)
    check_out = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='present')
    method = models.CharField(max_length=20, choices=METHOD_CHOICES, default='qr_scan')
    hours_worked = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    notes = models.TextField(blank=True, help_text="Reason for manual override or note")
    recorded_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='recorded_attendances')

    class Meta:
        db_table = 'staff_attendance'
        unique_together = ['staff', 'date']
        ordering = ['-date', '-check_in']

    def save(self, *args, **kwargs):
        if hasattr(self.date, 'date'):
            self.date = self.date.date()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.staff.user.full_name} — {self.date} [{self.status}]"
