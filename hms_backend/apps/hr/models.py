"""
HR & Payroll Models
"""
from django.db import models
from apps.core.models import BaseModel
from apps.staff.models import Staff
from apps.authentication.models import User


class EmployeeContract(BaseModel):
    CONTRACT_TYPE_CHOICES = [
        ('permanent', 'Permanent'), ('contract', 'Contract'),
        ('visiting', 'Visiting'), ('probation', 'Probation'),
    ]
    staff = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='contracts')
    contract_type = models.CharField(max_length=20, choices=CONTRACT_TYPE_CHOICES)
    basic_salary = models.DecimalField(max_digits=12, decimal_places=2)
    house_rent_allowance = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    medical_allowance = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    transport_allowance = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    other_allowances = models.JSONField(default=dict, blank=True)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    document = models.FileField(upload_to='contracts/', null=True, blank=True)

    @property
    def gross_salary(self):
        return (self.basic_salary + self.house_rent_allowance +
                self.medical_allowance + self.transport_allowance)

    class Meta:
        db_table = 'employee_contracts'
        ordering = ['-start_date']


class Attendance(models.Model):
    STATUS_CHOICES = [
        ('present', 'Present'), ('absent', 'Absent'), ('late', 'Late Arrival'),
        ('half_day', 'Half Day'), ('holiday', 'Holiday'), ('weekend', 'Weekend'),
        ('leave', 'On Leave'),
    ]
    staff = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='attendance')
    date = models.DateField(db_index=True)
    check_in = models.TimeField(null=True, blank=True)
    check_out = models.TimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='present')
    overtime_hours = models.DecimalField(max_digits=4, decimal_places=2, default=0)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'attendance'
        unique_together = ['staff', 'date']
        ordering = ['-date']


class LeaveType(models.Model):
    name = models.CharField(max_length=100, unique=True)
    days_allowed_per_year = models.PositiveSmallIntegerField()
    is_paid = models.BooleanField(default=True)
    requires_approval = models.BooleanField(default=True)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = 'leave_types'


class LeaveRequest(BaseModel):
    STATUS_CHOICES = [
        ('pending', 'Pending'), ('approved', 'Approved'),
        ('rejected', 'Rejected'), ('cancelled', 'Cancelled'),
    ]
    staff = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='leave_requests')
    leave_type = models.ForeignKey(LeaveType, on_delete=models.CASCADE)
    from_date = models.DateField()
    to_date = models.DateField()
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    review_notes = models.TextField(blank=True)

    @property
    def days_requested(self):
        return (self.to_date - self.from_date).days + 1

    class Meta:
        db_table = 'leave_requests'
        ordering = ['-created_at']


class Payroll(BaseModel):
    STATUS_CHOICES = [
        ('draft', 'Draft'), ('approved', 'Approved'), ('paid', 'Paid'),
    ]
    staff = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='payrolls')
    month = models.PositiveSmallIntegerField()
    year = models.PositiveSmallIntegerField()
    working_days = models.PositiveSmallIntegerField(default=0)
    present_days = models.PositiveSmallIntegerField(default=0)
    absent_days = models.PositiveSmallIntegerField(default=0)
    leave_days = models.PositiveSmallIntegerField(default=0)
    overtime_hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    basic_salary = models.DecimalField(max_digits=12, decimal_places=2)
    total_allowances = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    gross_salary = models.DecimalField(max_digits=12, decimal_places=2)
    income_tax = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    eobi_deduction = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    other_deductions = models.JSONField(default=dict, blank=True)
    total_deductions = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    net_salary = models.DecimalField(max_digits=12, decimal_places=2)

    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='draft')
    generated_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    payment_reference = models.CharField(max_length=100, blank=True)

    class Meta:
        db_table = 'payroll'
        unique_together = ['staff', 'month', 'year']
        ordering = ['-year', '-month']


class Payslip(models.Model):
    payroll = models.OneToOneField(Payroll, on_delete=models.CASCADE, related_name='payslip')
    pdf_file = models.FileField(upload_to='payslips/')
    generated_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'payslips'
