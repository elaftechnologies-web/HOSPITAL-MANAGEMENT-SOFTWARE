from django.urls import re_path
from .consumers import OPDQueueConsumer

websocket_urlpatterns = [
    re_path(r'ws/opd/queue/(?P<dept_id>\d+)/$', OPDQueueConsumer.as_asgi()),
]
