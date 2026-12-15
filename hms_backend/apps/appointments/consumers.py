"""
OPD Queue WebSocket Consumer
Real-time queue updates for reception & waiting room displays.
"""
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import OPDToken, QueueState


class OPDQueueConsumer(AsyncWebsocketConsumer):
    """WebSocket consumer for OPD queue updates."""

    async def connect(self):
        self.dept_id = self.scope['url_route']['kwargs']['dept_id']
        self.group_name = f'opd_queue_{self.dept_id}'

        # Join department queue group
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        await self.accept()

        # Send current queue state on connect
        state = await self.get_queue_state()
        await self.send(text_data=json.dumps({
            'type': 'queue_state',
            'data': state,
        }))

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.group_name,
            self.channel_name
        )

    async def receive(self, text_data):
        """Handle messages from WebSocket (ping/subscribe)."""
        data = json.loads(text_data)
        if data.get('type') == 'ping':
            await self.send(text_data=json.dumps({'type': 'pong'}))

    async def queue_update(self, event):
        """Handle queue update messages from channel layer."""
        await self.send(text_data=json.dumps({
            'type': 'queue_update',
            'data': event['data'],
        }))

    @database_sync_to_async
    def get_queue_state(self):
        from django.utils import timezone
        today = timezone.now().date()
        try:
            state = QueueState.objects.get(department_id=self.dept_id, date=today)
            waiting_tokens = OPDToken.objects.filter(
                department_id=self.dept_id,
                date=today,
                status='waiting'
            ).count()
            return {
                'current_token': state.current_token,
                'total_issued': state.total_issued,
                'waiting_count': waiting_tokens,
                'is_open': state.is_open,
                'average_wait_mins': state.average_wait_mins,
                'date': str(today),
            }
        except QueueState.DoesNotExist:
            return {
                'current_token': 0,
                'total_issued': 0,
                'waiting_count': 0,
                'is_open': False,
                'average_wait_mins': 15,
                'date': str(today),
            }
