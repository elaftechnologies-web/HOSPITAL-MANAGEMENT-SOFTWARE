"""
Core Custom Exception Handlers
"""
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
import logging

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is not None:
        error_data = {
            'success': False,
            'error': {
                'status_code': response.status_code,
                'message': _get_error_message(response.data),
                'detail': response.data,
            }
        }
        response.data = error_data

    return response


def _get_error_message(data):
    if isinstance(data, dict):
        if 'detail' in data:
            return str(data['detail'])
        for key, value in data.items():
            if isinstance(value, list) and value:
                return f"{key}: {value[0]}"
        return "Validation error"
    if isinstance(data, list) and data:
        return str(data[0])
    return str(data)


class HMSAPIException(Exception):
    """Base HMS API Exception"""
    status_code = status.HTTP_400_BAD_REQUEST
    default_message = "An error occurred"

    def __init__(self, message=None):
        self.message = message or self.default_message
        super().__init__(self.message)


class ResourceNotFound(HMSAPIException):
    status_code = status.HTTP_404_NOT_FOUND
    default_message = "Resource not found"


class InsufficientPermissions(HMSAPIException):
    status_code = status.HTTP_403_FORBIDDEN
    default_message = "You do not have permission to perform this action"


class BedNotAvailable(HMSAPIException):
    default_message = "No beds available in the selected ward"


class SlotNotAvailable(HMSAPIException):
    default_message = "The selected appointment slot is not available"


class InsufficientStock(HMSAPIException):
    default_message = "Insufficient stock available"
