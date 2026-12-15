"""
HR Signals — Trigger notifications for leave requests and attendance issues
"""
import logging
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import LeaveRequest, Attendance
from apps.authentication.models import Role
from apps.notifications.service import notify_role

logger = logging.getLogger(__name__)


@receiver(post_save, sender=LeaveRequest)
def leave_request_notif(sender, instance, created, **kwargs):
    try:
        if created:
            staff_name = instance.staff.user.get_full_name()
            notify_role(
                role_name=Role.HR_OFFICER,
                category="hr",
                title=f"New Leave Request: {staff_name}",
                message=f"{staff_name} submitted a leave request ({instance.leave_type.name}) for {instance.days_requested} day(s).",
                priority="normal",
                link="/admin/hr",
                idempotency_key=f"leave_{instance.id}_created",
            )
    except Exception as e:
        logger.error(f"leave_request_notif error: {e}")


@receiver(post_save, sender=Attendance)
def attendance_notif(sender, instance, created, **kwargs):
    try:
        if instance.status == "absent":
            staff_name = instance.staff.user.get_full_name()
            notify_role(
                role_name=Role.HR_OFFICER,
                category="hr",
                title=f"Staff Absence Alert: {staff_name}",
                message=f"{staff_name} was marked ABSENT on {instance.date}.",
                priority="normal",
                link="/admin/hr",
                idempotency_key=f"att_absent_{instance.id}_{instance.date}",
            )
    except Exception as e:
        logger.error(f"attendance_notif error: {e}")
