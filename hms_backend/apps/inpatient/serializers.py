"""
Inpatient & Ward Management Serializers
"""
from rest_framework import serializers
from django.db import transaction
from django.utils import timezone
from .models import (
    Ward, Bed, Admission, DischargeSummary,
    OperationTheatre, OTSurgery, OTSurgeryConsumable
)
from apps.patients.models import Patient
from apps.staff.models import Staff
from apps.authentication.models import User


class BedSerializer(serializers.ModelSerializer):
    ward_name = serializers.ReadOnlyField(source='ward.name')
    ward_type = serializers.ReadOnlyField(source='ward.ward_type')
    current_patient = serializers.SerializerMethodField()

    class Meta:
        model = Bed
        fields = ['id', 'ward', 'ward_name', 'ward_type', 'bed_number', 'status', 'current_patient']

    def get_current_patient(self, obj):
        if obj.status == 'occupied':
            admission = obj.admission_set.filter(status='active').first()
            if admission:
                return {
                    'admission_id': admission.id,
                    'patient_id': admission.patient.id,
                    'patient_name': admission.patient.full_name,
                    'patient_mrn': admission.patient.mrn,
                    'doctor_name': admission.attending_doctor.user.full_name if admission.attending_doctor else 'Staff Doctor',
                    'admission_date': admission.admission_date,
                    'diagnosis': admission.diagnosis_on_admission
                }
        return None


class WardSerializer(serializers.ModelSerializer):
    available_beds_count = serializers.ReadOnlyField()
    beds = BedSerializer(many=True, read_only=True)

    class Meta:
        model = Ward
        fields = ['id', 'name', 'ward_type', 'floor', 'total_beds', 'available_beds_count', 'charge_per_day', 'beds', 'is_active']


class AdmissionSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    patient_phone = serializers.ReadOnlyField(source='patient.phone')
    bed_number = serializers.ReadOnlyField(source='bed.bed_number')
    ward_name = serializers.ReadOnlyField(source='bed.ward.name')
    attending_doctor_name = serializers.ReadOnlyField(source='attending_doctor.user.full_name')

    class Meta:
        model = Admission
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn', 'patient_phone', 'bed', 'bed_number',
            'ward_name', 'attending_doctor', 'attending_doctor_name', 'admission_date',
            'expected_discharge', 'actual_discharge', 'status', 'diagnosis_on_admission', 'created_at',
        ]


class AdmissionCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Admission
        fields = ['id', 'patient', 'bed', 'attending_doctor', 'expected_discharge', 'diagnosis_on_admission', 'admission_notes']

    def validate_bed(self, bed):
        if bed.status != 'available':
            raise serializers.ValidationError(f"Bed {bed.bed_number} is currently {bed.status}.")
        return bed

    def create(self, validated_data):
        bed = validated_data['bed']
        request_user = self.context['request'].user if 'request' in self.context else None

        with transaction.atomic():
            validated_data['admission_date'] = timezone.now()
            validated_data['status'] = 'active'
            if request_user and request_user.is_authenticated:
                validated_data['admitted_by'] = request_user

            admission = Admission.objects.create(**validated_data)

            # Update Bed status to Occupied
            bed.status = 'occupied'
            bed.save()

            return admission


class DischargeSerializer(serializers.Serializer):
    discharge_diagnosis = serializers.CharField(required=True)
    treatment_given = serializers.CharField(required=True)
    discharge_instructions = serializers.CharField(required=True)

    def validate(self, attrs):
        admission = self.context['admission']
        if admission.status == 'discharged':
            raise serializers.ValidationError("Patient is already discharged.")
        return attrs


# ─── Operation Theatre & Surgical Consumables Serializers ─────────────────────

class OperationTheatreSerializer(serializers.ModelSerializer):
    class Meta:
        model = OperationTheatre
        fields = ['id', 'name', 'code', 'floor', 'is_active']


class OTSurgeryConsumableSerializer(serializers.ModelSerializer):
    item_name = serializers.ReadOnlyField(source='item.name')
    item_sku = serializers.ReadOnlyField(source='item.sku')
    item_unit = serializers.ReadOnlyField(source='item.unit')

    class Meta:
        model = OTSurgeryConsumable
        fields = [
            'id', 'surgery', 'item', 'item_name', 'item_sku', 'item_unit',
            'quantity_used', 'unit_cost', 'total_cost', 'notes', 'created_at'
        ]
        read_only_fields = ['unit_cost', 'total_cost', 'created_at']

    def validate(self, attrs):
        item = attrs['item']
        quantity_used = attrs['quantity_used']

        # 1. Check if item has stock configured
        try:
            stock = item.stock
        except Exception:
            raise serializers.ValidationError({"item": f"Consumable item '{item.name}' has no active stock record in inventory."})

        # 2. Block/Warn if trying to use more than currently available stock
        if quantity_used > stock.quantity_available:
            raise serializers.ValidationError({
                "quantity_used": f"Insufficient stock for '{item.name}'. Currently available: {stock.quantity_available} {item.unit}, but requested: {quantity_used} {item.unit}."
            })

        return attrs

    def create(self, validated_data):
        item = validated_data['item']
        surgery = validated_data['surgery']
        quantity_used = validated_data['quantity_used']
        request_user = self.context['request'].user if ('request' in self.context and self.context['request'].user.is_authenticated) else None

        with transaction.atomic():
            stock = item.stock
            quantity_before = stock.quantity_available

            # a) Deduct quantity from inventory stock immediately
            stock.quantity_available -= quantity_used
            stock.save()

            # Unit cost & total cost
            unit_cost = item.unit_price or 0
            total_cost = unit_cost * quantity_used

            validated_data['unit_cost'] = unit_cost
            validated_data['total_cost'] = total_cost
            validated_data['recorded_by'] = request_user

            consumable = OTSurgeryConsumable.objects.create(**validated_data)

            # c) Record stock movement log entry
            from apps.inventory.models import StockMovement
            StockMovement.objects.create(
                item=item,
                movement_type='out',
                quantity=quantity_used,
                reference_number=f"OT-SURGERY-{surgery.id}",
                performed_by=request_user,
                notes=f"Used in OT Surgery '{surgery.procedure_name}' for Patient {surgery.patient.full_name}",
                quantity_before=quantity_before,
                quantity_after=stock.quantity_available,
            )

            # d) Add cost of consumables used to patient's OT charges & final billing automatically
            surgery.total_consumable_cost += total_cost
            surgery.save()

            # Billing integration: add line item to patient invoice
            from apps.billing.models import Invoice, InvoiceItem
            invoice = Invoice.objects.filter(patient=surgery.patient, status__in=['draft', 'pending']).first()
            if not invoice:
                invoice = Invoice.objects.create(
                    patient=surgery.patient,
                    status='pending',
                    notes=f"Auto-generated for OT Surgery: {surgery.procedure_name}",
                    created_by=request_user
                )

            InvoiceItem.objects.create(
                invoice=invoice,
                description=f"OT Consumable: {item.name} (x{quantity_used} {item.unit})",
                quantity=quantity_used,
                unit_price=unit_cost,
                is_taxable=False
            )
            invoice.recalculate()

            # 3. LOW STOCK INTERACTION: Trigger low stock alert notification
            if stock.quantity_available <= item.reorder_level:
                from apps.notifications.models import Notification
                recipients = User.objects.filter(is_staff=True, is_active=True)[:10]
                for r in recipients:
                    key = f"low_stock_ot_{item.id}_{r.id}_{timezone.now().date()}_{stock.quantity_available}"
                    if not Notification.objects.filter(idempotency_key=key).exists():
                        Notification.objects.create(
                            recipient=r,
                            category="ot",
                            priority="urgent",
                            title=f"Low Stock Alert: {item.name}",
                            message=f"Stock for '{item.name}' dropped to {stock.quantity_available} {item.unit} (Reorder level: {item.reorder_level}) after OT surgery usage.",
                            link="/inventory/items",
                            idempotency_key=key
                        )

            return consumable


class OTSurgerySerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    ot_room_name = serializers.ReadOnlyField(source='ot_room.name')
    lead_surgeon_name = serializers.ReadOnlyField(source='lead_surgeon.user.full_name')
    anesthetist_name = serializers.ReadOnlyField(source='anesthetist.user.full_name')
    consumables = OTSurgeryConsumableSerializer(many=True, read_only=True)

    class Meta:
        model = OTSurgery
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn', 'admission', 'ot_room', 'ot_room_name',
            'lead_surgeon', 'lead_surgeon_name', 'anesthetist', 'anesthetist_name',
            'procedure_name', 'scheduled_date', 'start_time', 'end_time', 'status',
            'surgery_notes', 'total_consumable_cost', 'consumables', 'created_at'
        ]
