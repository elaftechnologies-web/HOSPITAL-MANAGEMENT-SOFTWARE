"""
Inpatient Signals — Trigger notifications for ward, ICU, and admission events
"""
import logging
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import ICURecord, Admission
from apps.authentication.models import Role
from apps.notifications.service import notify, notify_role, notify_admin

logger = logging.getLogger(__name__)


@receiver(post_save, sender=ICURecord)
def icu_record_notif(sender, instance, created, **kwargs):
    try:
        admission = instance.admission
        patient_name = admission.patient.full_name
        doctor_user = admission.attending_doctor.user if admission.attending_doctor else None

        # Check for concerning vitals or low GCS score
        if instance.gcs_score is not None and instance.gcs_score <= 8:
            title = f"CONCERNING VITALS Alert: {patient_name}"
            msg = f"Patient {patient_name} GCS score dropped to {instance.gcs_score} (Critical)."
            if doctor_user:
                notify(
                    recipient=doctor_user,
                    category="ipd",
                    title=title,
                    message=msg,
                    priority="critical",
                    link="/doctor/patients",
                    idempotency_key=f"icu_gcs_{instance.id}",
                )
            notify_role(
                role_name=Role.NURSE,
                category="ipd",
                title=title,
                message=msg,
                priority="critical",
                link="/doctor/patients",
                idempotency_key=f"icu_gcs_nurse_{instance.id}",
            )
            notify_admin(
                category="admin",
                title=f"CRITICAL Event: Patient {patient_name} ICU Vitals Deteriorated",
                message=msg,
                priority="critical",
                link="/admin/inpatient",
                idempotency_key=f"icu_gcs_admin_{instance.id}",
            )
    except Exception as e:
        logger.error(f"icu_record_notif error: {e}")


@receiver(post_save, sender=Admission)
def admission_notif(sender, instance, created, **kwargs):
    try:
        if created:
            patient_name = instance.patient.full_name
            ward_name = instance.bed.ward.name if instance.bed else "Unassigned Ward"

            # Notify Nurses
            notify_role(
                role_name=Role.NURSE,
                category="ipd",
                title=f"New Patient Admission: {patient_name}",
                message=f"{patient_name} admitted to {ward_name}.",
                priority="normal",
                link="/doctor/patients",
                idempotency_key=f"adm_{instance.id}_nurse",
            )

            # If attending doctor assigned, notify doctor
            if instance.attending_doctor:
                notify(
                    recipient=instance.attending_doctor.user,
                    category="ipd",
                    title=f"New Inpatient Assigned: {patient_name}",
                    message=f"{patient_name} admitted to {ward_name} under your care.",
                    priority="normal",
                    link="/doctor/patients",
                    idempotency_key=f"adm_{instance.id}_doc",
                )
    except Exception as e:
        logger.error(f"admission_notif error: {e}")
