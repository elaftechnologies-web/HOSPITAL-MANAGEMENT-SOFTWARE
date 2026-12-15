"""
Billing Signals — Trigger notifications for high value or overdue invoices
"""
import logging
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Invoice
from apps.authentication.models import Role
from apps.notifications.service import notify_role

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Invoice)
def invoice_notif(sender, instance, created, **kwargs):
    try:
        if instance.total_amount >= 50000 and (created or instance.status == "pending"):
            patient_name = instance.patient.full_name
            notify_role(
                role_name=Role.ACCOUNTANT,
                category="billing",
                title=f"High-Value Invoice: {instance.invoice_number}",
                message=f"High-value invoice for {patient_name} generated (PKR {instance.total_amount:,.2f}).",
                priority="urgent",
                link="/admin/billing",
                idempotency_key=f"inv_{instance.id}_high_value",
            )
        elif instance.status == "overdue":
            patient_name = instance.patient.full_name
            notify_role(
                role_name=Role.ACCOUNTANT,
                category="billing",
                title=f"Invoice Overdue: {instance.invoice_number}",
                message=f"Invoice for {patient_name} is overdue (Balance: PKR {instance.balance:,.2f}).",
                priority="urgent",
                link="/admin/billing",
                idempotency_key=f"inv_{instance.id}_overdue",
            )
    except Exception as e:
        logger.error(f"invoice_notif error: {e}")
