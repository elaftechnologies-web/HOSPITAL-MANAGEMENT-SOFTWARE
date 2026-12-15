"""
Notification Service — Central creation utility.

All parts of the HMS call:
    from apps.notifications.service import notify

Usage:
    notify(
        recipient=user_obj,            # or pass recipient_id=<uuid>
        category="lab",
        title="Critical Lab Result",
        message="Patient Ahmed Ali — Potassium 6.8 mEq/L (HIGH)",
        priority="critical",           # "normal" | "urgent" | "critical"
        link="/admin/lab/requests/123",
        idempotency_key="lab_report_42_critical",  # optional dedup key
        extra={"patient_id": "...", "test": "Potassium"},
    )
"""
import logging
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.utils import timezone

logger = logging.getLogger(__name__)


def notify(
    *,
    recipient=None,
    recipient_id=None,
    category: str = "system",
    title: str,
    message: str,
    priority: str = "normal",
    link: str = "",
    idempotency_key: str | None = None,
    extra: dict | None = None,
) -> "Notification | None":
    """
    Create a Notification record and push it via WebSocket to the recipient.
    Returns the Notification instance or None if suppressed/duplicate.
    """
    from .models import Notification, NotificationPreference

    if recipient is None and recipient_id is None:
        logger.warning("notify() called with no recipient")
        return None

    if recipient is None:
        from apps.authentication.models import User
        try:
            recipient = User.objects.get(id=recipient_id)
        except User.DoesNotExist:
            logger.warning(f"notify(): User {recipient_id} not found")
            return None

    # ── Dedup check ──────────────────────────────────────────────────
    if idempotency_key:
        if Notification.objects.filter(idempotency_key=idempotency_key).exists():
            logger.debug(f"notify(): duplicate key {idempotency_key} — skipped")
            return None

    # ── Preference check ─────────────────────────────────────────────
    prefs = getattr(recipient, "_notif_prefs_cache", None)
    if prefs is None:
        prefs, _ = NotificationPreference.objects.get_or_create(user=recipient)
        recipient._notif_prefs_cache = prefs

    if not prefs.is_enabled_for(category, priority):
        logger.debug(f"notify(): suppressed by prefs for {recipient} — {category}/{priority}")
        return None

    # ── Create DB record ─────────────────────────────────────────────
    notif = Notification.objects.create(
        recipient=recipient,
        category=category,
        priority=priority,
        title=title,
        message=message,
        link=link,
        extra=extra or {},
        idempotency_key=idempotency_key or None,
    )

    # ── Push via WebSocket ───────────────────────────────────────────
    _push_ws(notif)

    logger.info(f"notify(): [{priority.upper()}] → {recipient.email} — {title}")
    return notif


def _push_ws(notif):
    """Fire-and-forget: push notification payload to user's WS channel."""
    try:
        channel_layer = get_channel_layer()
        if channel_layer is None:
            return
        group_name = f"user_{notif.recipient_id}_notifications"
        payload = _serialise(notif)
        async_to_sync(channel_layer.group_send)(
            group_name,
            {"type": "new_notification", "data": payload},
        )
    except Exception as exc:
        logger.warning(f"notify() WS push failed: {exc}")


def _serialise(notif) -> dict:
    return {
        "id":         str(notif.id),
        "category":   notif.category,
        "priority":   notif.priority,
        "title":      notif.title,
        "message":    notif.message,
        "link":       notif.link,
        "extra":      notif.extra,
        "is_read":    notif.is_read,
        "created_at": notif.created_at.isoformat(),
    }


# ─── Bulk helpers — notify all users in a role ────────────────────────────────

def notify_role(
    *,
    role_name: str,
    category: str,
    title: str,
    message: str,
    priority: str = "normal",
    link: str = "",
    idempotency_key: str | None = None,
    extra: dict | None = None,
):
    """Send notification to ALL active users with the given built-in role."""
    from apps.authentication.models import User
    recipients = User.objects.filter(
        roles__name=role_name, is_active=True
    ).distinct()
    for user in recipients:
        ikey = f"{idempotency_key}_{user.id}" if idempotency_key else None
        notify(
            recipient=user, category=category, title=title,
            message=message, priority=priority, link=link,
            idempotency_key=ikey, extra=extra or {},
        )


def notify_admin(
    *,
    category: str,
    title: str,
    message: str,
    priority: str = "urgent",
    link: str = "",
    idempotency_key: str | None = None,
    extra: dict | None = None,
):
    """Notify all ADMIN and SUPER_ADMIN users."""
    from apps.authentication.models import Role, User
    admins = User.objects.filter(
        roles__name__in=[Role.ADMIN, Role.SUPER_ADMIN], is_active=True
    ).distinct()
    for admin in admins:
        ikey = f"{idempotency_key}_{admin.id}" if idempotency_key else None
        notify(
            recipient=admin, category=category, title=title,
            message=message, priority=priority, link=link,
            idempotency_key=ikey, extra=extra or {},
        )
