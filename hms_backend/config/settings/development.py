from .base import *

DEBUG = True

try:
    import debug_toolbar  # noqa
    INSTALLED_APPS += ['debug_toolbar']
    MIDDLEWARE += ['debug_toolbar.middleware.DebugToolbarMiddleware']
except ImportError:
    pass

INTERNAL_IPS = ['127.0.0.1']

# Use console email backend for dev
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'

# Use InMemoryChannelLayer for instant local notifications when Redis container is off
CHANNEL_LAYERS = {
    'default': {
        'BACKEND': 'channels.layers.InMemoryChannelLayer',
    },
}

