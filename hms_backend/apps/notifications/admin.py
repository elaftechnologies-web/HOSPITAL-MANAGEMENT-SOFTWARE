from django.contrib import admin
from .models import Notification, NotificationPreference


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ["title", "recipient", "category", "priority", "is_read", "created_at"]
    list_filter = ["category", "priority", "is_read"]
    search_fields = ["title", "message", "recipient__email"]
    ordering = ["-created_at"]
    readonly_fields = ["id", "created_at", "read_at"]


@admin.register(NotificationPreference)
class NotificationPreferenceAdmin(admin.ModelAdmin):
    list_display = ["user", "min_priority", "sound_enabled", "updated_at"]
    search_fields = ["user__email"]
