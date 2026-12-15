"""
Appointment & OPD Signals — Trigger notifications for appointment status changes
"""
import logging
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Appointment, OPDToken
from apps.authentication.models import Role
from apps.notifications.service import notify, notify_role

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Appointment)
def appointment_status_notif(sender, instance, created, **kwargs):
    try:
        patient_name = instance.patient.full_name
        doctor_user = instance.doctor.user

        if instance.status == "in_progress":
            # Patient checked in and in queue for doctor
            notify(
                recipient=doctor_user,
                category="appointment",
                title=f"Patient Waiting in Queue: {patient_name}",
                message=f"{patient_name} has checked in for {instance.get_appointment_type_display()} consultation.",
                priority="normal",
                link="/doctor/appointments",
                idempotency_key=f"appt_{instance.id}_in_progress",
            )
        elif instance.status == "completed":
            # Doctor finished consultation -> notify Receptionist
            notify_role(
                role_name=Role.RECEPTIONIST,
                category="appointment",
                title=f"Consultation Finished: {patient_name}",
                message=f"Dr. {doctor_user.get_full_name()} completed consultation for {patient_name}. Ready for checkout & billing.",
                priority="normal",
                link="/reception/billing",
                idempotency_key=f"appt_{instance.id}_completed",
            )
        elif instance.appointment_type == "emergency" and created:
            # Emergency Appointment created -> notify doctor & ER staff
            notify(
                recipient=doctor_user,
                category="emergency",
                title=f"EMERGENCY Patient Assigned: {patient_name}",
                message=f"Emergency patient {patient_name} assigned to your care immediately.",
                priority="critical",
                link="/doctor/patients",
                idempotency_key=f"appt_{instance.id}_emergency",
            )
            notify_role(
                role_name=Role.RECEPTIONIST,
                category="emergency",
                title=f"Emergency Patient Arrived: {patient_name}",
                message=f"Emergency registration needed for {patient_name}.",
                priority="urgent",
                link="/reception/patients",
                idempotency_key=f"appt_{instance.id}_emergency_rec",
            )
    except Exception as e:
        logger.error(f"appointment_status_notif error: {e}")
