"""
Billing & Insurance Serializers
"""
from rest_framework import serializers
from django.db import transaction
from django.utils import timezone
from .models import Invoice, InvoiceItem, Payment, InsuranceProvider, InsuranceClaim, ServiceCharge
from apps.patients.models import Patient
from apps.authentication.models import User


class ServiceChargeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceCharge
        fields = ['id', 'name', 'service_type', 'base_price', 'is_taxable', 'tax_percentage']


class InvoiceItemSerializer(serializers.ModelSerializer):
    total = serializers.ReadOnlyField()

    class Meta:
        model = InvoiceItem
        fields = ['id', 'description', 'quantity', 'unit_price', 'discount_on_item', 'total']


class PaymentSerializer(serializers.ModelSerializer):
    received_by_name = serializers.ReadOnlyField(source='received_by.full_name')

    class Meta:
        model = Payment
        fields = ['id', 'amount', 'payment_method', 'transaction_id', 'status', 'paid_at', 'received_by_name', 'notes']


class InvoiceListSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    patient_phone = serializers.ReadOnlyField(source='patient.phone')

    class Meta:
        model = Invoice
        fields = [
            'id', 'invoice_number', 'patient', 'patient_name', 'patient_mrn', 'patient_phone',
            'subtotal', 'discount_amount', 'tax_amount', 'total_amount', 'paid_amount',
            'balance', 'status', 'created_at',
        ]


class InvoiceDetailSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.full_name')
    patient_mrn = serializers.ReadOnlyField(source='patient.mrn')
    patient_phone = serializers.ReadOnlyField(source='patient.phone')
    patient_cnic = serializers.ReadOnlyField(source='patient.cnic')
    items = InvoiceItemSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)

    class Meta:
        model = Invoice
        fields = [
            'id', 'invoice_number', 'patient', 'patient_name', 'patient_mrn', 'patient_phone', 'patient_cnic',
            'subtotal', 'discount_amount', 'tax_amount', 'total_amount', 'paid_amount',
            'balance', 'status', 'items', 'payments', 'notes', 'created_at',
        ]


class InvoiceItemCreateSerializer(serializers.Serializer):
    description = serializers.CharField(max_length=300)
    quantity = serializers.IntegerField(default=1, min_value=1)
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2)


class InvoiceCreateSerializer(serializers.ModelSerializer):
    items = InvoiceItemCreateSerializer(many=True, write_only=True)
    discount_amount = serializers.DecimalField(max_digits=10, decimal_places=2, default=0)

    class Meta:
        model = Invoice
        fields = ['id', 'patient', 'items', 'discount_amount', 'notes']

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        discount_amount = validated_data.pop('discount_amount', 0)
        request_user = self.context['request'].user if 'request' in self.context else None

        with transaction.atomic():
            invoice = Invoice.objects.create(
                created_by=request_user if request_user and request_user.is_authenticated else None,
                discount_amount=discount_amount,
                status='pending',
                **validated_data
            )

            subtotal = 0
            for item in items_data:
                desc = item['description']
                qty = item['quantity']
                price = item['unit_price']
                item_total = qty * price
                subtotal += item_total

                InvoiceItem.objects.create(
                    invoice=invoice,
                    description=desc,
                    quantity=qty,
                    unit_price=price
                )

            invoice.subtotal = subtotal
            invoice.total_amount = max(0, subtotal - discount_amount)
            invoice.balance = invoice.total_amount
            invoice.save()

            return invoice


class RecordPaymentSerializer(serializers.Serializer):
    amount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=1)
    payment_method = serializers.ChoiceField(choices=Payment.PAYMENT_METHOD_CHOICES, default='cash')
    transaction_id = serializers.CharField(required=False, allow_blank=True, default='')
    notes = serializers.CharField(required=False, allow_blank=True, default='')

    def validate(self, attrs):
        invoice = self.context['invoice']
        amount = attrs['amount']
        if amount > invoice.balance:
            raise serializers.ValidationError({
                "amount": f"Payment amount PKR {amount} exceeds remaining balance due PKR {invoice.balance}."
            })
        return attrs
