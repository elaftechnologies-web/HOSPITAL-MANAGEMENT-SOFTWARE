from rest_framework import serializers
from .models import ReportTemplate, ReportTemplateVersion
from .defaults import REPORT_TYPES, REPORT_FIELDS_SCHEMA


class ReportTemplateVersionSerializer(serializers.ModelSerializer):
    published_by_name = serializers.CharField(source='published_by.full_name', read_only=True)

    class Meta:
        model = ReportTemplateVersion
        fields = [
            'id', 'version_number', 'layout_config',
            'published_by', 'published_by_name', 'published_at', 'notes'
        ]


class ReportTemplateSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)
    updated_by_name = serializers.CharField(source='updated_by.full_name', read_only=True)
    versions = ReportTemplateVersionSerializer(many=True, read_only=True)
    available_schema_fields = serializers.SerializerMethodField()

    class Meta:
        model = ReportTemplate
        fields = [
            'id', 'report_type', 'name', 'description',
            'layout_config', 'draft_config', 'version', 'status',
            'is_active', 'created_by', 'created_by_name',
            'updated_by', 'updated_by_name', 'created_at', 'updated_at',
            'versions', 'available_schema_fields'
        ]
        read_only_fields = ['id', 'version', 'created_at', 'updated_at']

    def get_available_schema_fields(self, obj):
        return REPORT_FIELDS_SCHEMA.get(obj.report_type, [])
