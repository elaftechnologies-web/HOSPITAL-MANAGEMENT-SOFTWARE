"""
Notification REST API Views
"""
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone
from .models import Notification, NotificationPreference
from .serializers import NotificationSerializer, NotificationPreferenceSerializer


class NotificationListView(generics.ListAPIView):
    """
    GET /api/v1/notifications/
    Query params:
      ?unread=true          — only unread
      ?category=lab         — filter by category
      ?priority=critical    — filter by priority
    """
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Notification.objects.filter(recipient=self.request.user)
        params = self.request.query_params
        if params.get("unread") == "true":
            qs = qs.filter(is_read=False)
        if cat := params.get("category"):
            qs = qs.filter(category=cat)
        if pri := params.get("priority"):
            qs = qs.filter(priority=pri)
        return qs.order_by("-created_at")


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def unread_count(request):
    """GET /api/v1/notifications/unread-count/"""
    count = Notification.objects.filter(
        recipient=request.user, is_read=False
    ).count()
    return Response({"unread_count": count})


@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def mark_read(request, pk):
    """PATCH /api/v1/notifications/<id>/read/"""
    try:
        notif = Notification.objects.get(pk=pk, recipient=request.user)
    except Notification.DoesNotExist:
        return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
    notif.mark_read()
    return Response({"id": str(notif.id), "is_read": True})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def mark_all_read(request):
    """POST /api/v1/notifications/mark-all-read/"""
    updated = Notification.objects.filter(
        recipient=request.user, is_read=False
    ).update(is_read=True, read_at=timezone.now())
    return Response({"marked_read": updated})


class NotificationPreferenceView(generics.RetrieveUpdateAPIView):
    """GET/PUT /api/v1/notifications/preferences/"""
    serializer_class = NotificationPreferenceSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        prefs, _ = NotificationPreference.objects.get_or_create(user=self.request.user)
        return prefs
