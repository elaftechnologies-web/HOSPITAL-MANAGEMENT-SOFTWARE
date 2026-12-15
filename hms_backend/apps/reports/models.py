"""
Report Template Models for MedCare HMS
"""
from django.db import models
from apps.core.models import BaseModel
from apps.authentication.models import User
from .defaults import REPORT_TYPES, get_default_config


class ReportTemplate(BaseModel):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('published', 'Published'),
    ]

    report_type = models.CharField(max_length=50, choices=REPORT_TYPES, unique=True, db_index=True)
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    layout_config = models.JSONField(default=dict, help_text="Structured JSON layout configuration")
    draft_config = models.JSONField(null=True, blank=True, help_text="Unpublished draft configuration")
    version = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='published')
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='created_report_templates')
    updated_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL, related_name='updated_report_templates')

    def __str__(self):
        return f"{self.name} (v{self.version})"

    def save(self, *args, **kwargs):
        if not self.layout_config:
            self.layout_config = get_default_config(self.report_type)
        super().save(*args, **kwargs)

    class Meta:
        db_table = 'report_templates'
        ordering = ['name']


class ReportTemplateVersion(models.Model):
    template = models.ForeignKey(ReportTemplate, on_delete=models.CASCADE, related_name='versions')
    version_number = models.PositiveIntegerField()
    layout_config = models.JSONField()
    published_by = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    published_at = models.DateTimeField(auto_now_add=True)
    notes = models.CharField(max_length=255, blank=True)

    class Meta:
        db_table = 'report_template_versions'
        ordering = ['-version_number']
        unique_together = ('template', 'version_number')

    def __str__(self):
        return f"{self.template.name} — Version {self.version_number}"
