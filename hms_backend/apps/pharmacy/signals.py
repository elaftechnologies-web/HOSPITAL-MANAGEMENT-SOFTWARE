"""
Pharmacy Signals — Trigger notifications on pharmacy events
"""
import logging
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Prescription, DrugBatch
from apps.authentication.models import Role
from apps.notifications.service import notify_role

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Prescription)
def prescription_notif(sender, instance, created, **kwargs):
    try:
        if created:
            patient_name = instance.patient.full_name
            doctor_name = instance.doctor.user.get_full_name()

            # Notify Pharmacists
            notify_role(
                role_name=Role.PHARMACIST,
                category="pharmacy",
                title=f"New Prescription: {patient_name}",
                message=f"Prescription submitted by Dr. {doctor_name} for {patient_name}.",
                priority="normal",
                link="/pharmacy/prescriptions",
                idempotency_key=f"rx_{instance.id}_created_pharm",
                extra={"prescription_id": str(instance.id), "patient": patient_name},
            )

            # Notify Nurses
            notify_role(
                role_name=Role.NURSE,
                category="pharmacy",
                title=f"Medication Prescribed: {patient_name}",
                message=f"Dr. {doctor_name} prescribed new medication for {patient_name}.",
                priority="normal",
                link="/doctor/prescriptions",
                idempotency_key=f"rx_{instance.id}_created_nurse",
            )
    except Exception as e:
        logger.error(f"prescription_notif error: {e}")


@receiver(post_save, sender=DrugBatch)
def drug_batch_stock_notif(sender, instance, created, **kwargs):
    try:
        drug = instance.drug
        if drug.total_stock <= drug.reorder_level:
            priority = "critical" if drug.total_stock == 0 else "urgent"
            notify_role(
                role_name=Role.PHARMACIST,
                category="pharmacy",
                title=f"Low Stock Alert: {drug.name}",
                message=f"{drug.name} stock level is low ({drug.total_stock} {drug.unit} remaining).",
                priority=priority,
                link="/pharmacy/drugs",
                idempotency_key=f"drug_stock_{drug.id}_{drug.total_stock}",
            )
    except Exception as e:
        logger.error(f"drug_batch_stock_notif error: {e}")
