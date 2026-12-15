"""
Inventory Serializers
"""
from rest_framework import serializers
from django.db import transaction
import uuid
from .models import ItemCategory, Supplier, Item, Stock, StockMovement, PurchaseOrder
from apps.authentication.models import User


class ItemCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ItemCategory
        fields = ['id', 'name', 'description']


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = ['id', 'name', 'contact_person', 'email', 'phone', 'address', 'is_active']


class ItemSerializer(serializers.ModelSerializer):
    category_name = serializers.ReadOnlyField(source='category.name')
    supplier_name = serializers.ReadOnlyField(source='preferred_supplier.name')
    current_stock = serializers.ReadOnlyField()
    is_low_stock = serializers.SerializerMethodField()

    class Meta:
        model = Item
        fields = [
            'id', 'name', 'sku', 'category', 'category_name', 'unit', 'is_consumable',
            'is_equipment', 'reorder_level', 'current_stock', 'is_low_stock',
            'preferred_supplier', 'supplier_name', 'description', 'is_active', 'created_at',
        ]

    def get_is_low_stock(self, obj):
        return obj.current_stock <= obj.reorder_level


class ItemCreateUpdateSerializer(serializers.ModelSerializer):
    initial_stock = serializers.IntegerField(write_only=True, required=False, default=50)

    class Meta:
        model = Item
        fields = [
            'id', 'name', 'sku', 'category', 'unit', 'is_consumable', 'is_equipment',
            'reorder_level', 'preferred_supplier', 'description', 'initial_stock', 'is_active',
        ]

    def create(self, validated_data):
        initial_stock = validated_data.pop('initial_stock', 50)
        
        # Auto generate SKU if empty
        if not validated_data.get('sku'):
            validated_data['sku'] = f"SKU-{str(uuid.uuid4().int)[:6]}"

        with transaction.atomic():
            item = Item.objects.create(**validated_data)
            Stock.objects.create(item=item, quantity_available=initial_stock)
            return item


class StockMovementSerializer(serializers.ModelSerializer):
    performed_by_name = serializers.ReadOnlyField(source='performed_by.full_name')

    class Meta:
        model = StockMovement
        fields = [
            'id', 'item', 'movement_type', 'quantity', 'quantity_before', 'quantity_after',
            'reference_number', 'performed_by_name', 'notes', 'created_at',
        ]


class AdjustStockSerializer(serializers.Serializer):
    movement_type = serializers.ChoiceField(choices=['in', 'out', 'adjustment'])
    quantity = serializers.IntegerField(min_value=1)
    notes = serializers.CharField(required=False, allow_blank=True, default='')

    def validate(self, attrs):
        item = self.context['item']
        mov_type = attrs['movement_type']
        qty = attrs['quantity']

        if mov_type == 'out' and qty > item.current_stock:
            raise serializers.ValidationError({
                "quantity": f"Cannot remove {qty} units; only {item.current_stock} units available in stock."
            })
        return attrs
