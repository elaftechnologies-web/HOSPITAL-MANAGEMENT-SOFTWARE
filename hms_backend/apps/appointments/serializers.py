"""
Appointment & OPD Queue Serializers
"""
from rest_framework import serializers
from django.db import transaction
from django.utils import timezone
from .models import Appointment, OPDToken, QueueState, OPDTokenReceipt, OPDReceiptCounter
from apps.patients.models import Patient
from apps.staff.models import Staff, Department


def _amount_to_words(amount) -> str:
    """Convert a decimal fee amount to English words (Rupees only)."""
    try:
        from num2words import num2words
        rupees = int(amount)
        paisa = round((float(amount) - rupees) * 100)
        text = num2words(rupees, lang='en').title()
        if paisa:
            return f"Rupees {text} and {paisa} Paisa Only"
        return f"Rupees {text} Only"
    except Exception:
        return f"Rupees {amount}"


class OPDTokenReceiptSerializer(serializers.ModelSerializer):
    payment_method_display = serializers.ReadOnlyField(source='get_payment_method_display')
    operator_name = serializers.SerializerMethodField()

    class Meta:
        model = OPDTokenReceipt
        fields = [
            'id', 'receipt_number', 'fee_amount', 'payment_method',
            'payment_method_display', 'amount_in_words', 'operator',
            'operator_name', 'reprint_count', 'created_at',
        ]

    def get_operator_name(self, obj):
        if obj.operator:
            return obj.operator.get_full_name() or obj.operator.username
        return None


class OPDTokenSerializer(serializers.ModelSerializer):
    department_name = serializers.ReadOnlyField(source='department.name')
    receipt = OPDTokenReceiptSerializer(read_only=True)

    class Meta:
        model = OPDToken
        fields = [
            'id', 'token_number', 'department', 'department_name',
            'date', 'status', 'issued_at', 'called_at', 'completed_at',
            'receipt',
        ]


class AppointmentListSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    patient_phone = serializers.ReadOnlyField(source='patient.phone')
    doctor_name = serializers.ReadOnlyField(source='doctor.user.full_name')
    department_name = serializers.ReadOnlyField(source='department.name')
    token_number = serializers.SerializerMethodField()
    receipt_number = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn', 'patient_phone',
            'doctor', 'doctor_name', 'department', 'department_name',
            'appointment_date', 'slot_time', 'appointment_type',
            'status', 'token_number', 'receipt_number', 'chief_complaint', 'created_at',
        ]

    def get_token_number(self, obj):
        if hasattr(obj, 'token') and obj.token:
            return obj.token.token_number
        return None

    def get_receipt_number(self, obj):
        try:
            if hasattr(obj, 'token') and obj.token and hasattr(obj.token, 'receipt'):
                return obj.token.receipt.receipt_number
        except Exception:
            pass
        return None


class AppointmentDetailSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    patient_phone = serializers.ReadOnlyField(source='patient.phone')
    patient_gender = serializers.ReadOnlyField(source='patient.gender')
    patient_age = serializers.ReadOnlyField(source='patient.age')
    doctor_name = serializers.ReadOnlyField(source='doctor.user.full_name')
    doctor_specialization = serializers.SerializerMethodField()
    doctor_pmdc_no = serializers.ReadOnlyField(source='doctor.pmdc_no')
    department_name = serializers.ReadOnlyField(source='department.name')
    token = OPDTokenSerializer(read_only=True)

    class Meta:
        model = Appointment
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn', 'patient_phone',
            'patient_gender', 'patient_age',
            'doctor', 'doctor_name', 'doctor_specialization', 'doctor_pmdc_no',
            'department', 'department_name',
            'appointment_date', 'slot_time', 'appointment_type', 'status', 'token',
            'chief_complaint', 'notes', 'cancellation_reason', 'created_at',
        ]

    def get_doctor_specialization(self, obj):
        try:
            return obj.doctor.specialization.name if obj.doctor.specialization else ''
        except Exception:
            return ''


class AppointmentCreateSerializer(serializers.ModelSerializer):
    notes = serializers.CharField(required=False, allow_blank=True, allow_null=True, default='')
    chief_complaint = serializers.CharField(required=False, allow_blank=True, allow_null=True, default='')
    fee_amount = serializers.DecimalField(
        max_digits=10, decimal_places=2, required=False, default=0,
        help_text="OPD consultation fee charged at reception."
    )
    payment_method = serializers.ChoiceField(
        choices=OPDTokenReceipt.PAYMENT_METHOD_CHOICES,
        default='cash', required=False,
        help_text="Payment method for the consultation fee."
    )

    class Meta:
        model = Appointment
        fields = [
            'id', 'patient', 'doctor', 'appointment_date', 'slot_time',
            'appointment_type', 'chief_complaint', 'notes',
            'fee_amount', 'payment_method',
        ]

    def validate(self, attrs):
        if attrs.get('notes') is None:
            attrs['notes'] = ''
        if attrs.get('chief_complaint') is None:
            attrs['chief_complaint'] = ''

        doctor = attrs.get('doctor')
        appointment_date = attrs.get('appointment_date')
        slot_time = attrs.get('slot_time')

        if not doctor.is_active:
            raise serializers.ValidationError({"doctor": "Selected doctor is currently inactive."})

        # Prevent double-booking same doctor at exact same date & slot_time
        existing = Appointment.objects.filter(
            doctor=doctor,
            appointment_date=appointment_date,
            slot_time=slot_time,
            status__in=['pending', 'confirmed', 'in_progress']
        )
        if self.instance:
            existing = existing.exclude(id=self.instance.id)

        if existing.exists():
            raise serializers.ValidationError({
                "slot_time": f"Dr. {doctor.user.full_name} is already booked for slot {slot_time} on {appointment_date}."
            })

        return attrs

    def create(self, validated_data):
        # Pop fee fields — not on the Appointment model itself
        fee_amount = validated_data.pop('fee_amount', 0) or 0
        payment_method = validated_data.pop('payment_method', 'cash')

        doctor = validated_data['doctor']
        appointment_date = validated_data['appointment_date']
        department = doctor.department

        if not department:
            raise serializers.ValidationError({"doctor": "Doctor has no assigned department."})

        with transaction.atomic():
            validated_data['department'] = department
            validated_data['status'] = 'confirmed'
            request = self.context.get('request')
            booked_by_user = request.user if request and request.user.is_authenticated else None
            if booked_by_user:
                validated_data['booked_by'] = booked_by_user

            appointment = Appointment.objects.create(**validated_data)

            # ── RACE-SAFE Token Number via QueueState ──────────────────────
            # select_for_update() locks the QueueState row so concurrent
            # bookings in the same department on the same day cannot collide.
            queue_state, _ = QueueState.objects.select_for_update().get_or_create(
                department=department,
                date=appointment_date,
                defaults={'total_issued': 0, 'current_token': 0, 'is_open': True}
            )
            queue_state.total_issued += 1
            queue_state.save(update_fields=['total_issued', 'updated_at'])
            next_token_num = queue_state.total_issued

            token = OPDToken.objects.create(
                appointment=appointment,
                department=department,
                date=appointment_date,
                token_number=next_token_num,
                status='waiting'
            )

            # ── RACE-SAFE Receipt Number via OPDReceiptCounter ─────────────
            receipt_number = OPDReceiptCounter.next_receipt_number()
            amount_in_words = _amount_to_words(fee_amount)

            OPDTokenReceipt.objects.create(
                token=token,
                receipt_number=receipt_number,
                fee_amount=fee_amount,
                payment_method=payment_method,
                amount_in_words=amount_in_words,
                operator=booked_by_user,
            )

            return appointment
