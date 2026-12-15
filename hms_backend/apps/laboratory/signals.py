"""
Laboratory Signals — Trigger notifications on lab events
"""
import logging
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import TestRequest, LabReport, SampleCollection
from apps.authentication.models import Role
from apps.notifications.service import notify, notify_role, notify_admin

logger = logging.getLogger(__name__)


@receiver(post_save, sender=TestRequest)
def test_request_notif(sender, instance, created, **kwargs):
    try:
        patient_name = instance.patient.full_name
        if created:
            # Notify Lab Technicians about new test request
            priority = "urgent" if instance.priority in ("urgent", "stat") else "normal"
            notify_role(
                role_name=Role.LAB_TECHNICIAN,
                category="lab",
                title=f"New Lab Test Request ({instance.get_priority_display()})",
                message=f"New test requested for {patient_name} by Dr. {instance.requested_by.get_full_name()}.",
                priority=priority,
                link=f"/admin/lab/requests/{instance.id}",
                idempotency_key=f"lab_req_{instance.id}_created",
                extra={"request_id": str(instance.id), "patient": patient_name},
            )

        if instance.status == "sample_collected":
            notify_role(
                role_name=Role.LAB_TECHNICIAN,
                category="lab",
                title=f"Sample Collected: {patient_name}",
                message=f"Sample collected for {patient_name}. Ready for processing in lab.",
                priority="normal",
                link=f"/admin/lab/requests/{instance.id}",
                idempotency_key=f"lab_req_{instance.id}_sample",
            )

        elif instance.status == "completed":
            # Notify Receptionist that patient tests are completed and ready to print
            notify_role(
                role_name=Role.RECEPTIONIST,
                category="lab",
                title=f"Lab Results Complete — Ready to Print: {patient_name}",
                message=f"All lab test results completed for {patient_name}. Ready for printing/checkout.",
                priority="normal",
                link=f"/reception/patients/{instance.patient.id}",
                idempotency_key=f"lab_req_{instance.id}_ready_print",
            )
    except Exception as e:
        logger.error(f"test_request_notif error: {e}")


@receiver(post_save, sender=LabReport)
def lab_report_notif(sender, instance, created, **kwargs):
    try:
        req_item = instance.request_item
        test_req = req_item.request
        doctor = test_req.requested_by
        patient_name = test_req.patient.full_name
        test_name = req_item.test.name

        if instance.is_abnormal:
            # CRITICAL ALERT TO DOCTOR
            notify(
                recipient=doctor,
                category="lab",
                title=f"CRITICAL Lab Result: {patient_name}",
                message=f"ABNORMAL result for {test_name}: {instance.value} {instance.unit} (Ref: {instance.reference_range})",
                priority="critical",
                link=f"/doctor/lab",
                idempotency_key=f"lab_report_{instance.id}_critical",
                extra={"patient_name": patient_name, "test": test_name, "value": instance.value},
            )
            # CRITICAL EVENT ALSO TO ADMIN
            notify_admin(
                category="admin",
                title=f"CRITICAL Event: Lab Result for {patient_name}",
                message=f"Critical lab finding recorded for {patient_name} ({test_name}: {instance.value} {instance.unit}).",
                priority="critical",
                link=f"/admin/lab",
                idempotency_key=f"lab_report_{instance.id}_admin_critical",
            )
        else:
            # Normal result to Doctor
            notify(
                recipient=doctor,
                category="lab",
                title=f"Lab Result Ready: {patient_name}",
                message=f"Lab report available for {test_name}: {instance.value} {instance.unit}.",
                priority="normal",
                link=f"/doctor/lab",
                idempotency_key=f"lab_report_{instance.id}_normal",
            )
    except Exception as e:
        logger.error(f"lab_report_notif error: {e}")
