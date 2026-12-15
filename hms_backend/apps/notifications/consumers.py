"""
Notification WebSocket Consumer — MEDCARE HMS
Personal notification channel per authenticated user.
URL: ws://SERVER/ws/notifications/?token=<JWT>
Group: user_<user_id>_notifications
"""
import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser

logger = logging.getLogger(__name__)


class NotificationConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        user = self.scope.get("user")
        if not user or isinstance(user, AnonymousUser) or not user.is_authenticated:
            await self.close(code=4001)
            return

        self.user = user
        self.group_name = f"user_{user.id}_notifications"

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        # Send current unread count + last 20 notifications on connect
        payload = await self.get_initial_payload()
        await self.send(text_data=json.dumps({
            "type": "initial",
            "data": payload,
        }))
        logger.info(f"NotificationConsumer: connected user={user.email}")

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data):
        """Handle messages from client."""
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            return

        msg_type = data.get("type")

        if msg_type == "ping":
            await self.send(text_data=json.dumps({"type": "pong"}))

        elif msg_type == "mark_read":
            notif_id = data.get("notification_id")
            if notif_id:
                await self.mark_notification_read(notif_id)
                count = await self.get_unread_count()
                await self.send(text_data=json.dumps({
                    "type": "unread_count",
                    "count": count,
                }))

        elif msg_type == "mark_all_read":
            await self.mark_all_read()
            await self.send(text_data=json.dumps({
                "type": "unread_count",
                "count": 0,
            }))

    async def new_notification(self, event):
        """Called by channel layer when a new notification is pushed."""
        await self.send(text_data=json.dumps({
            "type": "new_notification",
            "data": event["data"],
        }))

    # ── DB helpers ──────────────────────────────────────────────────────────

    @database_sync_to_async
    def get_initial_payload(self):
        from .models import Notification
        notifs = (
            Notification.objects.filter(recipient=self.user)
            .order_by("-created_at")[:30]
        )
        unread = Notification.objects.filter(recipient=self.user, is_read=False).count()
        return {
            "unread_count": unread,
            "notifications": [_serialise(n) for n in notifs],
        }

    @database_sync_to_async
    def get_unread_count(self):
        from .models import Notification
        return Notification.objects.filter(recipient=self.user, is_read=False).count()

    @database_sync_to_async
    def mark_notification_read(self, notif_id):
        from .models import Notification
        from django.utils import timezone
        Notification.objects.filter(
            id=notif_id, recipient=self.user
        ).update(is_read=True, read_at=timezone.now())

    @database_sync_to_async
    def mark_all_read(self):
        from .models import Notification
        from django.utils import timezone
        Notification.objects.filter(
            recipient=self.user, is_read=False
        ).update(is_read=True, read_at=timezone.now())


def _serialise(n) -> dict:
    return {
        "id":         str(n.id),
        "category":   n.category,
        "priority":   n.priority,
        "title":      n.title,
        "message":    n.message,
        "link":       n.link,
        "extra":      n.extra,
        "is_read":    n.is_read,
        "created_at": n.created_at.isoformat(),
    }
