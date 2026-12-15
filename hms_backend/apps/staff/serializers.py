"""
Staff & Department Serializers
"""
from rest_framework import serializers
from django.db import transaction
import uuid
from .models import Department, Specialization, Staff, DoctorFee, Shift, DutyRoster, DoctorSchedule
from apps.authentication.models import User, Role


class DepartmentSerializer(serializers.ModelSerializer):
    staff_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = ['id', 'name', 'code', 'description', 'floor', 'phone_extension', 'is_active', 'staff_count']

    def get_staff_count(self, obj):
        return obj.staff.filter(is_active=True).count()


class SpecializationSerializer(serializers.ModelSerializer):
    department_name = serializers.ReadOnlyField(source='department.name')

    class Meta:
        model = Specialization
        fields = ['id', 'name', 'department', 'department_name']


class DoctorFeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = DoctorFee
        fields = ['id', 'consultation_fee', 'followup_fee', 'emergency_fee']


class StaffListSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField(source='user.full_name')
    first_name = serializers.ReadOnlyField(source='user.first_name')
    last_name = serializers.ReadOnlyField(source='user.last_name')
    email = serializers.ReadOnlyField(source='user.email')
    phone = serializers.ReadOnlyField(source='user.phone')
    cnic = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    department_name = serializers.ReadOnlyField(source='department.name')
    specialization_name = serializers.ReadOnlyField(source='specialization.name')
    consultation_fee = serializers.SerializerMethodField()

    class Meta:
        model = Staff
        fields = [
            'id', 'employee_id', 'full_name', 'first_name', 'last_name', 'email', 'phone', 'cnic',
            'role', 'designation', 'department', 'department_name', 'specialization',
            'specialization_name', 'consultation_fee', 'employment_type', 'is_active', 'created_at',
        ]

    def get_cnic(self, obj):
        return getattr(obj.user, 'cnic', '') if obj.user else ''

    def get_role(self, obj):
        if obj.user:
            role = obj.user.get_primary_role()
            return role.name if role else None
        return None

    def get_consultation_fee(self, obj):
        if hasattr(obj, 'fee_structure') and obj.fee_structure:
            return obj.fee_structure.consultation_fee
        return 0


class StaffDetailSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField(source='user.full_name')
    first_name = serializers.ReadOnlyField(source='user.first_name')
    last_name = serializers.ReadOnlyField(source='user.last_name')
    email = serializers.ReadOnlyField(source='user.email')
    phone = serializers.ReadOnlyField(source='user.phone')
    cnic = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    department_name = serializers.ReadOnlyField(source='department.name')
    specialization_name = serializers.ReadOnlyField(source='specialization.name')
    fee_structure = DoctorFeeSerializer(read_only=True)

    class Meta:
        model = Staff
        fields = [
            'id', 'employee_id', 'full_name', 'first_name', 'last_name', 'email', 'phone', 'cnic',
            'role', 'department', 'department_name', 'designation', 'specialization',
            'specialization_name', 'qualification', 'experience_years', 'license_no',
            'pmdc_no', 'employment_type', 'joining_date', 'office_phone', 'bio',
            'fee_structure', 'is_active', 'created_at',
        ]

    def get_cnic(self, obj):
        return getattr(obj.user, 'cnic', '') if obj.user else ''

    def get_role(self, obj):
        if obj.user:
            role = obj.user.get_primary_role()
            return role.name if role else None
        return None


class StaffCreateUpdateSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(write_only=True, required=False, min_length=6)
    first_name = serializers.CharField(write_only=True)
    last_name = serializers.CharField(write_only=True)
    phone = serializers.CharField(write_only=True)
    cnic = serializers.CharField(write_only=True, required=False, allow_blank=True)
    role_name = serializers.CharField(write_only=True, default='DOCTOR')
    consultation_fee = serializers.DecimalField(write_only=True, max_digits=8, decimal_places=2, required=False, default=0)

    class Meta:
        model = Staff
        fields = [
            'id', 'email', 'password', 'first_name', 'last_name', 'phone', 'cnic', 'role_name',
            'department', 'designation', 'specialization', 'qualification', 'experience_years',
            'license_no', 'pmdc_no', 'employment_type', 'joining_date', 'office_phone',
            'bio', 'consultation_fee', 'is_active',
        ]

    def create(self, validated_data):
        email = validated_data.pop('email')
        password = validated_data.pop('password', 'Hospital@123')
        first_name = validated_data.pop('first_name')
        last_name = validated_data.pop('last_name')
        phone = validated_data.pop('phone')
        cnic = validated_data.pop('cnic', '')
        role_name = validated_data.pop('role_name', 'DOCTOR')
        consultation_fee = validated_data.pop('consultation_fee', 0)

        with transaction.atomic():
            user = User.objects.create_user(
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name,
                phone=phone,
                is_staff=True
            )

            role_obj, _ = Role.objects.get_or_create(name=role_name)
            from apps.authentication.models import UserRole
            UserRole.objects.get_or_create(user=user, role=role_obj, defaults={'department': validated_data.get('department'), 'is_primary': True})

            emp_id = f"EMP-{str(uuid.uuid4().int)[:6]}"
            staff = Staff.objects.create(
                user=user,
                employee_id=emp_id,
                **validated_data
            )

            if consultation_fee or role_name == 'DOCTOR':
                DoctorFee.objects.create(doctor=staff, consultation_fee=consultation_fee)

            return staff

    def update(self, instance, validated_data):
        email = validated_data.pop('email', None)
        first_name = validated_data.pop('first_name', None)
        last_name = validated_data.pop('last_name', None)
        phone = validated_data.pop('phone', None)
        cnic = validated_data.pop('cnic', None)
        role_name = validated_data.pop('role_name', None)
        consultation_fee = validated_data.pop('consultation_fee', None)
        validated_data.pop('password', None)

        with transaction.atomic():
            user = instance.user
            if email: user.email = email
            if first_name: user.first_name = first_name
            if last_name: user.last_name = last_name
            if phone: user.phone = phone
            if role_name:
                role_obj, _ = Role.objects.get_or_create(name=role_name)
                from apps.authentication.models import UserRole
                UserRole.objects.update_or_create(user=user, defaults={'role': role_obj, 'is_primary': True})
            user.save()

            if consultation_fee is not None:
                DoctorFee.objects.update_or_create(
                    doctor=instance,
                    defaults={'consultation_fee': consultation_fee}
                )

            return super().update(instance, validated_data)


class DoctorScheduleSerializer(serializers.ModelSerializer):
    doctor_name = serializers.ReadOnlyField(source='doctor.user.full_name')

    class Meta:
        model = DoctorSchedule
        fields = ['id', 'doctor', 'doctor_name', 'day_of_week', 'start_time', 'end_time', 'slot_duration_mins', 'max_patients', 'is_active']


class DutyRosterSerializer(serializers.ModelSerializer):
    staff_name = serializers.ReadOnlyField(source='staff.user.full_name')
    department_name = serializers.ReadOnlyField(source='department.name')
    shift_name = serializers.ReadOnlyField(source='shift.name')

    class Meta:
        model = DutyRoster
        fields = ['id', 'staff', 'staff_name', 'shift', 'shift_name', 'department', 'department_name', 'date', 'status', 'notes']
