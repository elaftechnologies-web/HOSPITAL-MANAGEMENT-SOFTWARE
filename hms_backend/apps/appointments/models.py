"""
Appointment & OPD Queue Models
"""
from django.db import models
from django.utils import timezone
from apps.core.models import BaseModel
from apps.patients.models import Patient
from apps.staff.models import Staff, Department


class OPDReceiptCounter(models.Model):
    """
    Singleton model — exactly ONE row (id=1) holds the global ever-increasing
    receipt number for all OPD Fee Receipts.  Never resets.
    Atomic increments use select_for_update() inside a transaction.
    """
    last_number = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'opd_receipt_counter'

    @classmethod
    def next_receipt_number(cls) -> str:
        """
        Atomically increment and return the next formatted receipt number
        e.g. 'RCP-000001'.  MUST be called inside transaction.atomic().
        """
        from django.db import transaction
        with transaction.atomic():
            counter, _ = cls.objects.select_for_update().get_or_create(
                id=1, defaults={'last_number': 0}
            )
            counter.last_number += 1
            counter.save(update_fields=['last_number', 'updated_at'])
            return f"RCP-{counter.last_number:06d}"

    def __str__(self):
        return f"OPD Receipt Counter — current: {self.last_number}"


class Appointment(BaseModel):
    TYPE_CHOICES = [
        ('opd', 'OPD'),
        ('followup', 'Follow Up'),
        ('emergency', 'Emergency'),
        ('procedure', 'Procedure'),
        ('teleconsult', 'Tele Consultation'),
    ]
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('no_show', 'No Show'),
        ('rescheduled', 'Rescheduled'),
    ]

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='appointments')
    doctor = models.ForeignKey(Staff, on_delete=models.CASCADE, related_name='appointments')
    department = models.ForeignKey(Department, on_delete=models.CASCADE)
    booked_by = models.ForeignKey(
        'authentication.User', null=True, blank=True, on_delete=models.SET_NULL
    )

    appointment_date = models.DateField(db_index=True)
    slot_time = models.TimeField()
    appointment_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='opd')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    chief_complaint = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    cancellation_reason = models.TextField(blank=True)

    class Meta:
        db_table = 'appointments'
        ordering = ['appointment_date', 'slot_time']
        indexes = [
            models.Index(fields=['appointment_date', 'doctor']),
            models.Index(fields=['appointment_date', 'department']),
            models.Index(fields=['patient', 'appointment_date']),
        ]

    def __str__(self):
        return f"{self.patient.full_name} → Dr.{self.doctor.user.last_name} @ {self.appointment_date} {self.slot_time}"


class OPDToken(models.Model):
    STATUS_CHOICES = [
        ('waiting', 'Waiting'),
        ('in_progress', 'In Progress'),
        ('done', 'Done'),
        ('skipped', 'Skipped'),
    ]
    appointment = models.OneToOneField(Appointment, on_delete=models.CASCADE, related_name='token')
    token_number = models.PositiveIntegerField()
    department = models.ForeignKey(Department, on_delete=models.CASCADE)
    date = models.DateField(default=timezone.now)
    issued_at = models.DateTimeField(auto_now_add=True)
    called_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='waiting')

    class Meta:
        db_table = 'opd_tokens'
        unique_together = ['department', 'date', 'token_number']
        ordering = ['token_number']

    def __str__(self):
        return f"Token #{self.token_number} — {self.department.name}"


class QueueState(models.Model):
    """Real-time queue state per department per day."""
    department = models.ForeignKey(Department, on_delete=models.CASCADE)
    date = models.DateField()
    current_token = models.PositiveIntegerField(default=0)
    total_issued = models.PositiveIntegerField(default=0)
    is_open = models.BooleanField(default=True)
    average_wait_mins = models.PositiveSmallIntegerField(default=15)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'queue_states'
        unique_together = ['department', 'date']


class OPDTokenReceipt(models.Model):
    """
    Fee Receipt linked one-to-one with an OPDToken.
    Created atomically at the moment of appointment booking.
    Reprinting always uses the same record (same token + receipt numbers).
    """
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('card', 'Card / POS'),
        ('online', 'Online / Bank Transfer'),
        ('insurance', 'Insurance / TPL'),
        ('waived', 'Waived / Exempt'),
    ]

    token = models.OneToOneField(
        OPDToken, on_delete=models.CASCADE, related_name='receipt'
    )
    receipt_number = models.CharField(
        max_length=20, unique=True, db_index=True,
        help_text="Auto-generated e.g. RCP-000045. Never changes on reprint."
    )
    fee_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    payment_method = models.CharField(
        max_length=20, choices=PAYMENT_METHOD_CHOICES, default='cash'
    )
    amount_in_words = models.CharField(
        max_length=255, blank=True,
        help_text="Auto-filled by num2words. e.g. 'Rupees Five Hundred Only'"
    )
    operator = models.ForeignKey(
        'authentication.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='opd_receipts_issued',
        help_text="Receptionist who booked this token."
    )
    reprint_count = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'opd_token_receipts'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.receipt_number} — Token #{self.token.token_number}"
