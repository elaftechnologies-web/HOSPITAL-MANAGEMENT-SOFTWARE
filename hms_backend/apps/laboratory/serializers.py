"""
Laboratory Serializers
"""
from rest_framework import serializers
from django.db import transaction
from .models import TestCategory, LabTest, TestRequest, TestRequestItem, SampleCollection, LabReport
from apps.patients.models import Patient
from apps.authentication.models import User


class LabTestSerializer(serializers.ModelSerializer):
    category_name = serializers.ReadOnlyField(source='category.name')

    class Meta:
        model = LabTest
        fields = [
            'id', 'name', 'code', 'category', 'category_name', 'sample_type',
            'normal_range_male', 'normal_range_female', 'unit', 'price',
            'turnaround_hours', 'instructions', 'is_active',
        ]


class LabReportSerializer(serializers.ModelSerializer):
    technician_name = serializers.ReadOnlyField(source='technician.full_name')

    class Meta:
        model = LabReport
        fields = ['id', 'value', 'unit', 'is_abnormal', 'reference_range', 'interpretation', 'technician_name', 'created_at']


class TestRequestListSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    requested_by_name = serializers.ReadOnlyField(source='requested_by.full_name')
    test_names = serializers.SerializerMethodField()

    class Meta:
        model = TestRequest
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn', 'requested_by', 'requested_by_name',
            'test_names', 'priority', 'status', 'clinical_notes', 'created_at',
        ]

    def get_test_names(self, obj):
        return [item.test.name for item in obj.items.all()]


class TestRequestDetailSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    patient_phone = serializers.ReadOnlyField(source='patient.phone')
    requested_by_name = serializers.ReadOnlyField(source='requested_by.full_name')
    items = serializers.SerializerMethodField()

    class Meta:
        model = TestRequest
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn', 'patient_phone', 'requested_by',
            'requested_by_name', 'priority', 'status', 'clinical_notes', 'items', 'created_at',
        ]

    def get_items(self, obj):
        items_data = []
        for item in obj.items.select_related('test').all():
            report_data = None
            if hasattr(item, 'report') and item.report:
                report_data = LabReportSerializer(item.report).data
            items_data.append({
                'id': item.id,
                'test_id': item.test.id,
                'test_name': item.test.name,
                'test_code': item.test.code,
                'sample_type': item.test.sample_type,
                'status': item.status,
                'report': report_data
            })
        return items_data


class TestRequestCreateSerializer(serializers.ModelSerializer):
    test_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=True
    )

    class Meta:
        model = TestRequest
        fields = ['id', 'patient', 'test_ids', 'priority', 'clinical_notes']

    def create(self, validated_data):
        test_ids = validated_data.pop('test_ids')
        request_user = self.context['request'].user if 'request' in self.context else None

        with transaction.atomic():
            if request_user and request_user.is_authenticated:
                validated_data['requested_by'] = request_user
            else:
                # Default to first admin user if unauthenticated
                validated_data['requested_by'] = User.objects.first()

            test_request = TestRequest.objects.create(**validated_data)

            tests = LabTest.objects.filter(id__in=test_ids)
            for test in tests:
                TestRequestItem.objects.create(
                    request=test_request,
                    test=test,
                    status='pending'
                )

            return test_request
