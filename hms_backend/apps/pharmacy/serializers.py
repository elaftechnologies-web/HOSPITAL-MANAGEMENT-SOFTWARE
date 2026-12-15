"""
Pharmacy Serializers
"""
from rest_framework import serializers
from django.db import transaction
from django.utils import timezone
from datetime import timedelta
from .models import (
    DrugCategory, Drug, DrugBatch, Prescription, PrescriptionItem, DispensedItem,
    StockAdjustment, PharmacySale, PharmacySaleItem
)


class DrugCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = DrugCategory
        fields = ['id', 'name', 'description']


class DrugBatchSerializer(serializers.ModelSerializer):
    is_expired = serializers.ReadOnlyField()

    class Meta:
        model = DrugBatch
        fields = [
            'id', 'drug', 'batch_number', 'expiry_date', 'manufacture_date',
            'purchase_price', 'sale_price', 'quantity_received', 'quantity_available',
            'supplier_name', 'is_expired', 'is_active', 'created_at',
        ]


class DrugListSerializer(serializers.ModelSerializer):
    category_name = serializers.ReadOnlyField(source='category.name')
    total_stock = serializers.ReadOnlyField()
    is_low_stock = serializers.SerializerMethodField()
    is_expiring_soon = serializers.SerializerMethodField()
    latest_price = serializers.SerializerMethodField()

    class Meta:
        model = Drug
        fields = [
            'id', 'name', 'generic_name', 'brand_name', 'category', 'category_name',
            'form', 'strength', 'manufacturer', 'pack_size', 'unit_price', 'retail_price',
            'barcode', 'indication', 'side_effects', 'age_restriction', 'available_in',
            'unit', 'reorder_level', 'total_stock', 'latest_price', 'is_low_stock',
            'is_expiring_soon', 'requires_prescription', 'is_active', 'created_at',
        ]

    def get_is_low_stock(self, obj):
        return obj.total_stock <= obj.reorder_level

    def get_is_expiring_soon(self, obj):
        thirty_days_later = timezone.now().date() + timedelta(days=30)
        return obj.batches.filter(
            expiry_date__lte=thirty_days_later,
            expiry_date__gte=timezone.now().date(),
            quantity_available__gt=0
        ).exists()

    def get_latest_price(self, obj):
        if obj.retail_price > 0:
            return obj.retail_price
        batch = obj.batches.filter(quantity_available__gt=0).order_by('expiry_date').first()
        if batch:
            return batch.sale_price
        return 0


class DrugDetailSerializer(serializers.ModelSerializer):
    category_name = serializers.ReadOnlyField(source='category.name')
    total_stock = serializers.ReadOnlyField()
    batches = DrugBatchSerializer(many=True, read_only=True)

    class Meta:
        model = Drug
        fields = [
            'id', 'name', 'generic_name', 'brand_name', 'category', 'category_name',
            'form', 'strength', 'manufacturer', 'pack_size', 'unit_price', 'retail_price',
            'barcode', 'indication', 'side_effects', 'age_restriction', 'available_in',
            'requires_prescription', 'is_controlled', 'reorder_level', 'unit', 'description',
            'total_stock', 'batches', 'is_active', 'created_at',
        ]


class DrugCreateUpdateSerializer(serializers.ModelSerializer):
    batch_number = serializers.CharField(write_only=True, required=False, default="BATCH-001")
    expiry_date = serializers.DateField(write_only=True, required=False)
    purchase_price = serializers.DecimalField(write_only=True, max_digits=10, decimal_places=2, required=False, default=10)
    sale_price = serializers.DecimalField(write_only=True, max_digits=10, decimal_places=2, required=False, default=15)
    initial_stock = serializers.IntegerField(write_only=True, required=False, default=100)
    supplier_name = serializers.CharField(write_only=True, required=False, allow_blank=True, default="Primary Supplier")

    class Meta:
        model = Drug
        fields = [
            'id', 'name', 'generic_name', 'brand_name', 'category', 'form', 'strength',
            'manufacturer', 'pack_size', 'unit_price', 'retail_price', 'barcode',
            'indication', 'side_effects', 'age_restriction', 'available_in',
            'requires_prescription', 'reorder_level', 'unit', 'description', 'is_active',
            'batch_number', 'expiry_date', 'purchase_price', 'sale_price', 'initial_stock', 'supplier_name',
        ]

    def create(self, validated_data):
        batch_number = validated_data.pop('batch_number', 'BATCH-001')
        expiry_date = validated_data.pop('expiry_date', timezone.now().date() + timedelta(days=365))
        purchase_price = validated_data.pop('purchase_price', 10)
        sale_price = validated_data.pop('sale_price', 15)
        initial_stock = validated_data.pop('initial_stock', 100)
        supplier_name = validated_data.pop('supplier_name', 'Primary Supplier')

        with transaction.atomic():
            drug = Drug.objects.create(**validated_data)

            # Create default batch
            DrugBatch.objects.create(
                drug=drug,
                batch_number=batch_number,
                expiry_date=expiry_date or (timezone.now().date() + timedelta(days=365)),
                purchase_price=purchase_price,
                sale_price=sale_price,
                quantity_received=initial_stock,
                quantity_available=initial_stock,
                supplier_name=supplier_name
            )

            return drug


class DispenseSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1)
    notes = serializers.CharField(required=False, allow_blank=True, default='')

    def validate(self, attrs):
        drug = self.context['drug']
        qty = attrs['quantity']

        available_stock = drug.total_stock
        if qty > available_stock:
            raise serializers.ValidationError({
                "quantity": f"Requested {qty} units, but only {available_stock} units available in stock."
            })
        return attrs


class PrescriptionItemSerializer(serializers.ModelSerializer):
    drug_name = serializers.ReadOnlyField(source='drug.name')

    class Meta:
        model = PrescriptionItem
        fields = ['id', 'drug', 'drug_name', 'dosage', 'frequency', 'duration_days', 'quantity_prescribed', 'instructions']


class PrescriptionSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    doctor_name = serializers.ReadOnlyField(source='doctor.user.full_name')
    items = PrescriptionItemSerializer(many=True, read_only=True)

    class Meta:
        model = Prescription
        fields = [
            'id', 'patient', 'patient_name', 'patient_mrn', 'doctor', 'doctor_name',
            'appointment', 'prescribed_at', 'status', 'notes', 'items', 'created_at'
        ]


class StockAdjustmentSerializer(serializers.ModelSerializer):
    drug_name = serializers.ReadOnlyField(source='drug.name')
    batch_number = serializers.ReadOnlyField(source='batch.batch_number')
    adjusted_by_name = serializers.ReadOnlyField(source='adjusted_by.full_name')

    class Meta:
        model = StockAdjustment
        fields = [
            'id', 'drug', 'drug_name', 'batch', 'batch_number', 'quantity_removed',
            'reason', 'notes', 'adjusted_by', 'adjusted_by_name', 'created_at'
        ]


class PharmacySaleItemSerializer(serializers.ModelSerializer):
    drug_name = serializers.ReadOnlyField(source='drug.name')
    brand_name = serializers.ReadOnlyField(source='drug.brand_name')

    class Meta:
        model = PharmacySaleItem
        fields = ['id', 'drug', 'drug_name', 'brand_name', 'batch', 'quantity', 'unit_price', 'total_price']


class PharmacySaleSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    cashier_name = serializers.ReadOnlyField(source='cashier.full_name')
    items = PharmacySaleItemSerializer(many=True, read_only=True)

    class Meta:
        model = PharmacySale
        fields = [
            'id', 'invoice_number', 'customer_name', 'patient', 'patient_name',
            'subtotal', 'discount_amount', 'discount_percentage', 'tax_amount',
            'grand_total', 'payment_method', 'payment_status', 'cashier', 'cashier_name',
            'notes', 'items', 'created_at'
        ]


class POSCartItemSerializer(serializers.Serializer):
    drug_id = serializers.CharField()
    quantity = serializers.IntegerField(min_value=1)
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2)


class POSCheckoutSerializer(serializers.Serializer):
    customer_name = serializers.CharField(required=False, default='Walk-in Customer', allow_blank=True)
    patient_id = serializers.IntegerField(required=False, allow_null=True)
    payment_method = serializers.CharField(default='cash')
    discount_amount = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, default=0)
    notes = serializers.CharField(required=False, allow_blank=True, default='')
    items = POSCartItemSerializer(many=True)
