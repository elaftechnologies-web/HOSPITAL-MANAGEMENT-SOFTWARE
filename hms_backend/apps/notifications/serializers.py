"""
Notification Serializers
"""
from rest_framework import serializers
from .models import Notification, NotificationPreference


class NotificationSerializer(serializers.ModelSerializer):
    time_ago = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = [
            "id", "category", "priority", "title", "message",
            "link", "extra", "is_read", "read_at", "created_at", "time_ago",
        ]
        read_only_fields = fields

    def get_time_ago(self, obj):
        from django.utils import timezone
        from django.utils.timesince import timesince
        return timesince(obj.created_at, timezone.now())


class NotificationPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationPreference
        fields = ["enabled_categories", "min_priority", "sound_enabled", "updated_at"]
        read_only_fields = ["updated_at"]
