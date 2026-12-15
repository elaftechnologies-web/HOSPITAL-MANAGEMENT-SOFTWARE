"""
HR & Payroll Serializers
"""
from rest_framework import serializers
from django.db import transaction
from django.utils import timezone
from .models import Payroll, Attendance, LeaveRequest, EmployeeContract
from apps.staff.models import Staff


class AttendanceSerializer(serializers.ModelSerializer):
    staff_name = serializers.ReadOnlyField(source='staff.user.full_name')
    employee_id = serializers.ReadOnlyField(source='staff.employee_id')

    class Meta:
        model = Attendance
        fields = ['id', 'staff', 'staff_name', 'employee_id', 'date', 'status', 'check_in', 'check_out', 'notes']


class PayrollListSerializer(serializers.ModelSerializer):
    staff_name = serializers.ReadOnlyField(source='staff.user.full_name')
    employee_id = serializers.ReadOnlyField(source='staff.employee_id')
    department_name = serializers.ReadOnlyField(source='staff.department.name')
    role = serializers.SerializerMethodField()

    class Meta:
        model = Payroll
        fields = [
            'id', 'staff', 'staff_name', 'employee_id', 'department_name', 'role',
            'month', 'year', 'basic_salary', 'total_allowances', 'gross_salary',
            'total_deductions', 'net_salary', 'status', 'paid_at', 'created_at',
        ]

    def get_role(self, obj):
        if obj.staff and obj.staff.user:
            r = obj.staff.user.get_primary_role()
            return r.name if r else None
        return None


class PayrollCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payroll
        fields = [
            'id', 'staff', 'month', 'year', 'basic_salary',
            'total_allowances', 'total_deductions', 'notes'
        ]

    def create(self, validated_data):
        basic = validated_data['basic_salary']
        allowances = validated_data.get('total_allowances', 0)
        deductions = validated_data.get('total_deductions', 0)

        gross = basic + allowances
        net = max(0, gross - deductions)

        validated_data['gross_salary'] = gross
        validated_data['net_salary'] = net
        validated_data['status'] = 'draft'

        return super().create(validated_data)
