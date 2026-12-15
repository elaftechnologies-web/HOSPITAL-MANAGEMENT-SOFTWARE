"""
Inventory Views
"""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q
from django.db import transaction
from .models import ItemCategory, Supplier, Item, Stock, StockMovement
from .serializers import (
    ItemCategorySerializer, SupplierSerializer, ItemSerializer,
    ItemCreateUpdateSerializer, AdjustStockSerializer, StockMovementSerializer
)


class ItemCategoryViewSet(viewsets.ModelViewSet):
    queryset = ItemCategory.objects.all()
    serializer_class = ItemCategorySerializer
    permission_classes = [permissions.IsAuthenticated]


class ItemViewSet(viewsets.ModelViewSet):
    """
    CRUD for General Hospital Supplies & Equipment.
    GET    /inventory/items/               → List items with search & low_stock filters
    POST   /inventory/items/               → Add new inventory item & initial stock
    GET    /inventory/items/{id}/          → Item detail
    PUT    /inventory/items/{id}/          → Update item details
    DELETE /inventory/items/{id}/          → Soft delete / Deactivate
    POST   /inventory/items/{id}/adjust-stock/ → Process stock-in (restock) or stock-out (usage)
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Item.objects.select_related('category', 'preferred_supplier', 'stock').filter(is_active=True)

        # Search filter
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search) |
                Q(sku__icontains=search) |
                Q(description__icontains=search)
            )

        # Category filter
        cat_id = self.request.query_params.get('category', None)
        if cat_id:
            qs = qs.filter(category_id=cat_id)

        # Low Stock filter
        low_stock = self.request.query_params.get('low_stock', None)
        if low_stock == 'true':
            item_ids = []
            for item in qs:
                if item.current_stock <= item.reorder_level:
                    item_ids.append(item.id)
            qs = qs.filter(id__in=item_ids)

        return qs.order_by('name')

    def get_serializer_class(self):
        if self.action == 'list':
            return ItemSerializer
        if self.action in ['create', 'update', 'partial_update']:
            return ItemCreateUpdateSerializer
        return ItemSerializer

    @action(detail=True, methods=['post'], url_path='adjust-stock')
    def adjust_stock(self, request, pk=None):
        """Process stock-in (addition) or stock-out (deduction)."""
        item = self.get_object()
        serializer = AdjustStockSerializer(data=request.data, context={'item': item, 'request': request})
        serializer.is_valid(raise_exception=True)

        mov_type = serializer.validated_data['movement_type']
        qty = serializer.validated_data['quantity']
        notes = serializer.validated_data.get('notes', '')

        with transaction.atomic():
            stock_obj, _ = Stock.objects.get_or_create(item=item, defaults={'quantity_available': 0})
            qty_before = stock_obj.quantity_available

            if mov_type == 'in':
                stock_obj.quantity_available += qty
            elif mov_type == 'out':
                stock_obj.quantity_available -= qty
            elif mov_type == 'adjustment':
                stock_obj.quantity_available = qty

            stock_obj.save()
            qty_after = stock_obj.quantity_available

            movement = StockMovement.objects.create(
                item=item,
                movement_type=mov_type,
                quantity=qty,
                quantity_before=qty_before,
                quantity_after=qty_after,
                notes=notes,
                performed_by=request.user if request.user.is_authenticated else None
            )

            return Response({
                'message': f"Stock adjustment saved successfully. New stock: {qty_after} {item.unit}s",
                'current_stock': qty_after,
                'movement': StockMovementSerializer(movement).data
            })
