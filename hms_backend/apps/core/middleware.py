"""
Core Middleware — Audit Logging, Request Timing
"""
import time
import json
import logging
from django.utils.deprecation import MiddlewareMixin

logger = logging.getLogger('apps.core')

# Actions to skip logging
SKIP_PATHS = ['/admin/', '/api/v1/schema/', '/static/', '/media/']


class AuditLogMiddleware(MiddlewareMixin):
    """Logs all write operations (POST/PUT/PATCH/DELETE) to the audit log."""

    def process_response(self, request, response):
        if request.method in ('POST', 'PUT', 'PATCH', 'DELETE'):
            if any(request.path.startswith(p) for p in SKIP_PATHS):
                return response

            if request.user and request.user.is_authenticated:
                try:
                    from apps.authentication.models import AuditLog
                    AuditLog.objects.create(
                        user=request.user,
                        method=request.method,
                        path=request.path,
                        status_code=response.status_code,
                        ip_address=self._get_client_ip(request),
                    )
                except Exception:
                    pass  # Never break request due to audit log failure

        return response

    def _get_client_ip(self, request):
        x_forwarded = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded:
            return x_forwarded.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR', '')


class RequestTimingMiddleware(MiddlewareMixin):
    """Adds X-Response-Time header to all responses."""

    def process_request(self, request):
        request._start_time = time.time()

    def process_response(self, request, response):
        if hasattr(request, '_start_time'):
            duration = time.time() - request._start_time
            response['X-Response-Time'] = f"{duration:.3f}s"
        return response
