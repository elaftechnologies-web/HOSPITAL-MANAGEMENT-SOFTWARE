"""
Pharmacy Models
"""
from django.db import models
from django.utils import timezone
from apps.core.models import BaseModel
from apps.patients.models import Patient
from apps.staff.models import Staff
from apps.authentication.models import User


class DrugCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = 'drug_categories'


class Drug(BaseModel):
    FORM_CHOICES = [
        ('tablet', 'Tablet'), ('capsule', 'Capsule'), ('syrup', 'Syrup'),
        ('injection', 'Injection'), ('drop', 'Drop'), ('cream', 'Cream/Gel'),
        ('inhaler', 'Inhaler'), ('patch', 'Patch'), ('suppository', 'Suppository'),
        ('powder', 'Powder/Sachet'), ('solution', 'Bottle/IV Fluid'), ('other', 'Other'),
    ]

    name = models.CharField(max_length=200, db_index=True)
    generic_name = models.CharField(max_length=200)
    brand_name = models.CharField(max_length=200, blank=True)
    category = models.ForeignKey(DrugCategory, on_delete=models.SET_NULL, null=True)
    form = models.CharField(max_length=20, choices=FORM_CHOICES, default='tablet')
    strength = models.CharField(max_length=100, blank=True, help_text="e.g. 500mg, 250mg/5ml")
    manufacturer = models.CharField(max_length=200, blank=True)
    pack_size = models.CharField(max_length=100, blank=True, help_text="e.g. 10 tablets/strip, 100ml bottle")
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="Purchase price in PKR")
    retail_price = models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="Retail / MRP in PKR")
    barcode = models.CharField(max_length=100, blank=True, null=True, db_index=True)
    indication = models.TextField(blank=True, help_text="Fever, Pain, Infection, etc.")
    side_effects = models.TextField(blank=True)
    age_restriction = models.CharField(max_length=50, default='None')
    available_in = models.CharField(max_length=100, default='All cities')
    requires_prescription = models.BooleanField(default=True)
    is_controlled = models.BooleanField(default=False)
    reorder_level = models.PositiveIntegerField(default=50)
    unit = models.CharField(max_length=20, default='Tablet', help_text="Tablet, Bottle, Vial, etc.")
    is_active = models.BooleanField(default=True)
    description = models.TextField(blank=True)

    def __str__(self):
        return f"{self.name} {self.strength} ({self.form})"

    @property
    def total_stock(self):
        return self.batches.filter(
            expiry_date__gt=timezone.now().date(),
            quantity_available__gt=0
        ).aggregate(
            total=models.Sum('quantity_available')
        )['total'] or 0

    class Meta:
        db_table = 'drugs'
        ordering = ['name']


class DrugBatch(BaseModel):
    drug = models.ForeignKey(Drug, on_delete=models.CASCADE, related_name='batches')
    batch_number = models.CharField(max_length=100)
    expiry_date = models.DateField()
    manufacture_date = models.DateField(null=True, blank=True)
    date_received = models.DateField(default=timezone.now)
    purchase_price = models.DecimalField(max_digits=10, decimal_places=2)
    sale_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity_received = models.PositiveIntegerField()
    quantity_available = models.PositiveIntegerField()
    supplier_name = models.CharField(max_length=200, blank=True)
    is_active = models.BooleanField(default=True)

    @property
    def is_expired(self):
        return self.expiry_date < timezone.now().date()

    class Meta:
        db_table = 'drug_batches'
        unique_together = ['drug', 'batch_number']


class StockAdjustment(BaseModel):
    REASON_CHOICES = [
        ('expired', 'Expired Medicine Removal'),
        ('damaged', 'Damaged / Broken Packaging'),
        ('recount', 'Inventory Audit Recount'),
        ('returned', 'Returned to Supplier'),
        ('other', 'Other Reason'),
    ]
    drug = models.ForeignKey(Drug, on_delete=models.CASCADE, related_name='adjustments')
    batch = models.ForeignKey(DrugBatch, on_delete=models.SET_NULL, null=True, blank=True)
    quantity_removed = models.PositiveIntegerField()
    reason = models.CharField(max_length=30, choices=REASON_CHOICES, default='recount')
    notes = models.TextField(blank=True)
    adjusted_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    class Meta:
        db_table = 'stock_adjustments'
        ordering = ['-created_at']


class Prescription(BaseModel):
    STATUS_CHOICES = [
        ('pending', 'Pending'), ('dispensed', 'Fully Dispensed'),
        ('partial', 'Partially Dispensed'), ('cancelled', 'Cancelled'),
    ]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='prescriptions')
    doctor = models.ForeignKey(Staff, on_delete=models.CASCADE)
    appointment = models.OneToOneField(
        'appointments.Appointment', null=True, blank=True, on_delete=models.SET_NULL
    )
    prescribed_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True)
    valid_until = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'prescriptions'
        ordering = ['-prescribed_at']


class PrescriptionItem(models.Model):
    FREQUENCY_CHOICES = [
        ('od', 'Once Daily'), ('bd', 'Twice Daily'), ('tds', 'Three Times Daily'),
        ('qid', 'Four Times Daily'), ('sos', 'As Needed'), ('stat', 'Immediately'),
        ('weekly', 'Once Weekly'), ('monthly', 'Once Monthly'),
    ]
    prescription = models.ForeignKey(Prescription, on_delete=models.CASCADE, related_name='items')
    drug = models.ForeignKey(Drug, on_delete=models.CASCADE)
    dosage = models.CharField(max_length=50, help_text="e.g. 1 tablet, 5ml")
    frequency = models.CharField(max_length=20, choices=FREQUENCY_CHOICES)
    duration_days = models.PositiveSmallIntegerField()
    quantity_prescribed = models.PositiveIntegerField()
    instructions = models.CharField(max_length=200, blank=True, help_text="e.g. After food, with water")
    is_dispensed = models.BooleanField(default=False)

    class Meta:
        db_table = 'prescription_items'


class DispensedItem(models.Model):
    prescription_item = models.ForeignKey(PrescriptionItem, on_delete=models.CASCADE)
    batch = models.ForeignKey(DrugBatch, on_delete=models.CASCADE)
    quantity_dispensed = models.PositiveIntegerField()
    dispensed_by = models.ForeignKey(User, on_delete=models.CASCADE)
    dispensed_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'dispensed_items'


class PharmacySale(BaseModel):
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'), ('card', 'Credit/Debit Card'), ('insurance', 'Health Insurance'),
        ('easypaisa', 'Easypaisa'), ('jazzcash', 'JazzCash'),
    ]
    invoice_number = models.CharField(max_length=100, unique=True, db_index=True)
    customer_name = models.CharField(max_length=200, default='Walk-in Customer')
    patient = models.ForeignKey(Patient, null=True, blank=True, on_delete=models.SET_NULL, related_name='pharmacy_sales')
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    grand_total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cash')
    payment_status = models.CharField(max_length=20, default='paid')
    cashier = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    notes = models.TextField(blank=True)

    class Meta:
        db_table = 'pharmacy_sales'
        ordering = ['-created_at']


class PharmacySaleItem(models.Model):
    sale = models.ForeignKey(PharmacySale, on_delete=models.CASCADE, related_name='items')
    drug = models.ForeignKey(Drug, on_delete=models.CASCADE)
    batch = models.ForeignKey(DrugBatch, null=True, blank=True, on_delete=models.SET_NULL)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_price = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        db_table = 'pharmacy_sale_items'
