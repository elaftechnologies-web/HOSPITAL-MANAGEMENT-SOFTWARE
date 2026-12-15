"""
Notifications Models — MEDCARE HMS
"""
import uuid
from django.db import models
from django.utils import timezone
from apps.authentication.models import User


class Notification(models.Model):
    """
    A notification targeted at a specific user.
    Covers all clinical, operational and system events.
    """

    CATEGORY_CHOICES = [
        ("lab",         "Laboratory"),
        ("pharmacy",    "Pharmacy"),
        ("appointment", "Appointment"),
        ("billing",     "Billing"),
        ("emergency",   "Emergency"),
        ("blood_bank",  "Blood Bank"),
        ("radiology",   "Radiology"),
        ("ot",          "Operation Theatre"),
        ("ipd",         "Inpatient"),
        ("hr",          "HR / Payroll"),
        ("admin",       "Admin / System"),
        ("system",      "System"),
    ]

    PRIORITY_CHOICES = [
        ("normal",   "Normal"),
        ("urgent",   "Urgent"),
        ("critical", "Critical"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="notifications"
    )
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default="system", db_index=True)
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default="normal", db_index=True)
    title = models.CharField(max_length=250)
    message = models.TextField()
    # Deep link to the relevant record in the frontend SPA
    link = models.CharField(max_length=500, blank=True)
    # Optional JSON context (serialised patient name, test name, etc.)
    extra = models.JSONField(default=dict, blank=True)
    is_read = models.BooleanField(default=False, db_index=True)
    read_at = models.DateTimeField(null=True, blank=True)
    # Deduplication — prevents the same event firing twice
    idempotency_key = models.CharField(max_length=300, unique=True, null=True, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "notifications"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["recipient", "is_read", "-created_at"]),
            models.Index(fields=["recipient", "category"]),
        ]

    def __str__(self):
        return f"[{self.priority.upper()}] {self.recipient} — {self.title}"

    def mark_read(self):
        if not self.is_read:
            self.is_read = True
            self.read_at = timezone.now()
            self.save(update_fields=["is_read", "read_at"])


class NotificationPreference(models.Model):
    """
    Per-user toggle for each notification category.
    Critical priority notifications are ALWAYS sent regardless of preferences.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="notification_prefs")
    # JSON: {category: bool}  e.g. {"lab": true, "pharmacy": false}
    enabled_categories = models.JSONField(default=dict, blank=True)
    # Minimum priority to receive: normal | urgent | critical
    min_priority = models.CharField(max_length=10, default="normal")
    # Sound alert for critical notifications (frontend respects this)
    sound_enabled = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "notification_preferences"

    def __str__(self):
        return f"Prefs({self.user})"

    def is_enabled_for(self, category: str, priority: str) -> bool:
        """Check if user wants this notification. Critical always passes."""
        if priority == "critical":
            return True
        if self.min_priority == "urgent" and priority == "normal":
            return False
        if self.min_priority == "critical" and priority in ("normal", "urgent"):
            return False
        # Check per-category toggle (default True if not set)
        return self.enabled_categories.get(category, True)
