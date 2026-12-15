from rest_framework import serializers
from apps.blood_bank.models import BloodDonor, BloodBag, BloodIssueRequest, BloodIssue


class BloodDonorSerializer(serializers.ModelSerializer):
    total_units_donated = serializers.ReadOnlyField()
    is_eligible_to_donate = serializers.ReadOnlyField()

    class Meta:
        model = BloodDonor
        fields = [
            'id', 'full_name', 'age', 'gender', 'cnic', 'phone',
            'blood_group', 'hemoglobin_level', 'last_donation_date',
            'total_units_donated', 'is_eligible_to_donate',
            'created_at', 'created_by'
        ]
        read_only_fields = ['id', 'created_at', 'created_by']


class BloodBagSerializer(serializers.ModelSerializer):
    donor_name = serializers.CharField(source='donor.full_name', read_only=True)
    component_type_display = serializers.CharField(source='get_component_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    collected_by_name = serializers.SerializerMethodField()

    class Meta:
        model = BloodBag
        fields = [
            'id', 'donor', 'donor_name', 'bag_id', 'blood_group',
            'component_type', 'component_type_display', 'collection_date',
            'expiry_date', 'hiv_status', 'hepatitis_b_status',
            'hepatitis_c_status', 'syphilis_status', 'status',
            'status_display', 'collected_by', 'collected_by_name', 'created_at'
        ]
        read_only_fields = ['id', 'bag_id', 'expiry_date', 'created_at']

    def get_collected_by_name(self, obj):
        if obj.collected_by:
            return obj.collected_by.get_full_name() or obj.collected_by.username
        return 'Blood Bank Officer'


class BloodIssueRequestSerializer(serializers.ModelSerializer):
    patient_name = serializers.CharField(source='patient.full_name', read_only=True)
    patient_mrn = serializers.CharField(source='patient.mrn', read_only=True)
    patient_age = serializers.IntegerField(source='patient.age', read_only=True)
    patient_gender = serializers.CharField(source='patient.gender', read_only=True)
    urgency_level_display = serializers.CharField(source='get_urgency_level_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = BloodIssueRequest
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn', 'patient_age',
            'patient_gender', 'patient_blood_group', 'ward_bed',
            'referring_doctor', 'referring_doctor_name', 'diagnosis_reason',
            'component_type_needed', 'quantity_needed', 'urgency_level',
            'urgency_level_display', 'status', 'status_display',
            'requested_by', 'requested_at'
        ]
        read_only_fields = ['id', 'requested_at']


class BloodIssueSerializer(serializers.ModelSerializer):
    issue_request_detail = BloodIssueRequestSerializer(source='issue_request', read_only=True)
    blood_bag_detail = BloodBagSerializer(source='blood_bag', read_only=True)
    crossmatched_by_name = serializers.SerializerMethodField()
    issued_by_name = serializers.SerializerMethodField()

    class Meta:
        model = BloodIssue
        fields = [
            'id', 'issue_request', 'issue_request_detail', 'blood_bag',
            'blood_bag_detail', 'crossmatch_result', 'crossmatched_by',
            'crossmatched_by_name', 'crossmatch_datetime', 'quantity_issued',
            'issued_by', 'issued_by_name', 'issued_datetime'
        ]
        read_only_fields = ['id', 'issued_datetime']

    def get_crossmatched_by_name(self, obj):
        if obj.crossmatched_by:
            return obj.crossmatched_by.get_full_name() or obj.crossmatched_by.username
        return 'Duty Hematologist'

    def get_issued_by_name(self, obj):
        if obj.issued_by:
            return obj.issued_by.get_full_name() or obj.issued_by.username
        return 'Blood Bank Staff'
