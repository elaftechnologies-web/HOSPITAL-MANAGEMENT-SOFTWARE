"""
Billing & Insurance Models
"""
import uuid
from django.db import models
from django.utils import timezone
from apps.core.models import BaseModel
from apps.patients.models import Patient
from apps.authentication.models import User


def generate_invoice_number():
    prefix = 'INV'
    unique_id = str(uuid.uuid4().int)[:8]
    year = timezone.now().year
    return f"{prefix}-{year}-{unique_id}"


class ServiceCharge(models.Model):
    SERVICE_TYPE_CHOICES = [
        ('opd', 'OPD Consultation'),
        ('ipd', 'IPD / Ward'),
        ('lab', 'Laboratory'),
        ('pharmacy', 'Pharmacy'),
        ('procedure', 'Procedure'),
        ('radiology', 'Radiology'),
        ('emergency', 'Emergency'),
        ('ambulance', 'Ambulance'),
        ('other', 'Other'),
    ]
    name = models.CharField(max_length=200)
    service_type = models.CharField(max_length=20, choices=SERVICE_TYPE_CHOICES)
    base_price = models.DecimalField(max_digits=10, decimal_places=2)
    tax_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    is_taxable = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} — PKR {self.base_price}"

    class Meta:
        db_table = 'service_charges'


class Invoice(BaseModel):
    STATUS_CHOICES = [
        ('draft', 'Draft'), ('pending', 'Pending'), ('partial', 'Partially Paid'),
        ('paid', 'Paid'), ('overdue', 'Overdue'), ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded'),
    ]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='invoices')
    appointment = models.ForeignKey(
        'appointments.Appointment', null=True, blank=True, on_delete=models.SET_NULL
    )
    admission = models.ForeignKey(
        'inpatient.Admission', null=True, blank=True, on_delete=models.SET_NULL
    )
    invoice_number = models.CharField(max_length=30, unique=True, default=generate_invoice_number)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    paid_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    balance = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    due_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)

    def recalculate(self):
        """Recalculate totals from line items."""
        items_total = sum(item.total for item in self.items.all())
        self.subtotal = items_total
        discount = (items_total * self.discount_percentage / 100) + self.discount_amount
        taxable = items_total - discount
        self.tax_amount = sum(
            item.total * item.tax_percentage / 100
            for item in self.items.all()
            if item.is_taxable
        )
        self.total_amount = taxable + self.tax_amount
        self.balance = self.total_amount - self.paid_amount
        self.save()

    def __str__(self):
        return f"{self.invoice_number} — {self.patient.full_name}"

    class Meta:
        db_table = 'invoices'
        ordering = ['-created_at']


class InvoiceItem(models.Model):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='items')
    service_charge = models.ForeignKey(ServiceCharge, on_delete=models.SET_NULL, null=True, blank=True)
    description = models.CharField(max_length=300)
    quantity = models.PositiveSmallIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    discount_on_item = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    is_taxable = models.BooleanField(default=False)

    @property
    def total(self):
        return (self.quantity * self.unit_price) - self.discount_on_item

    class Meta:
        db_table = 'invoice_items'


class Payment(BaseModel):
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('jazzcash', 'JazzCash'),
        ('easypaisa', 'Easypaisa'),
        ('credit_card', 'Credit Card'),
        ('debit_card', 'Debit Card'),
        ('bank_transfer', 'Bank Transfer'),
        ('cheque', 'Cheque'),
        ('insurance', 'Insurance'),
        ('waiver', 'Waiver / Write-off'),
    ]
    STATUS_CHOICES = [
        ('pending', 'Pending'), ('completed', 'Completed'),
        ('failed', 'Failed'), ('refunded', 'Refunded'),
    ]

    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='payments')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES)
    transaction_id = models.CharField(max_length=200, blank=True)
    gateway_response = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    paid_at = models.DateTimeField(null=True, blank=True)
    received_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']


class InsuranceProvider(models.Model):
    name = models.CharField(max_length=200, unique=True)
    code = models.CharField(max_length=20, unique=True)
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=20, blank=True)
    coverage_types = models.JSONField(default=list)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = 'insurance_providers'


class InsuranceClaim(BaseModel):
    STATUS_CHOICES = [
        ('submitted', 'Submitted'), ('approved', 'Approved'),
        ('rejected', 'Rejected'), ('partial', 'Partially Approved'),
        ('cancelled', 'Cancelled'),
    ]
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='claims')
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE)
    provider = models.ForeignKey(InsuranceProvider, on_delete=models.CASCADE)
    claim_number = models.CharField(max_length=100, unique=True)
    policy_number = models.CharField(max_length=100)
    claimed_amount = models.DecimalField(max_digits=12, decimal_places=2)
    approved_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='submitted')
    submitted_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)
    documents = models.JSONField(default=list)

    class Meta:
        db_table = 'insurance_claims'
