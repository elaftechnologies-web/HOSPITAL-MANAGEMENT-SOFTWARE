"""
MEDCARE HMS — ASGI Configuration with Django Channels
"""
import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import AllowedHostsOriginValidator

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')

django_asgi_app = get_asgi_application()

from apps.appointments.routing import websocket_urlpatterns as opd_patterns
from apps.notifications.routing import websocket_urlpatterns as notif_patterns
from channels_config.middleware import JWTAuthMiddlewareStack

all_ws_patterns = opd_patterns + notif_patterns

application = ProtocolTypeRouter({
    'http': django_asgi_app,
    'websocket': AllowedHostsOriginValidator(
        JWTAuthMiddlewareStack(
            URLRouter(all_ws_patterns)
        )
    ),
})
