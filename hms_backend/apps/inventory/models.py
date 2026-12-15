"""
Inventory Management Models
"""
from django.db import models
from apps.core.models import BaseModel
from apps.authentication.models import User


class ItemCategory(models.Model):
    name = models.CharField(max_length=150, unique=True)
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.SET_NULL, related_name='children')
    description = models.TextField(blank=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = 'item_categories'
        verbose_name_plural = 'item categories'


class Supplier(BaseModel):
    name = models.CharField(max_length=200, unique=True)
    contact_person = models.CharField(max_length=150, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=20)
    address = models.TextField(blank=True)
    ntn = models.CharField(max_length=20, blank=True, help_text="National Tax Number")
    payment_terms = models.CharField(max_length=100, blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = 'suppliers'


class Item(BaseModel):
    name = models.CharField(max_length=200)
    sku = models.CharField(max_length=50, unique=True)
    category = models.ForeignKey(ItemCategory, on_delete=models.SET_NULL, null=True)
    unit = models.CharField(max_length=30, help_text="Piece, Box, Liter, etc.")
    is_consumable = models.BooleanField(default=True)
    is_equipment = models.BooleanField(default=False)
    reorder_level = models.PositiveIntegerField(default=10)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, default=0, help_text="Unit price in PKR")
    preferred_supplier = models.ForeignKey(Supplier, on_delete=models.SET_NULL, null=True, blank=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.sku} — {self.name}"

    @property
    def current_stock(self):
        try:
            return self.stock.quantity_available
        except Stock.DoesNotExist:
            return 0

    class Meta:
        db_table = 'items'


class Stock(models.Model):
    item = models.OneToOneField(Item, on_delete=models.CASCADE, related_name='stock')
    quantity_available = models.IntegerField(default=0)
    warehouse_location = models.CharField(max_length=100, blank=True)
    last_updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.item.name}: {self.quantity_available} {self.item.unit}"

    class Meta:
        db_table = 'stock'


class StockMovement(BaseModel):
    MOVEMENT_TYPE_CHOICES = [
        ('in', 'Stock In'), ('out', 'Stock Out'), ('adjustment', 'Adjustment'),
        ('return', 'Return'), ('wastage', 'Wastage'),
    ]
    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name='movements')
    movement_type = models.CharField(max_length=20, choices=MOVEMENT_TYPE_CHOICES)
    quantity = models.IntegerField()
    reference_number = models.CharField(max_length=100, blank=True)
    performed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    notes = models.TextField(blank=True)
    quantity_before = models.IntegerField()
    quantity_after = models.IntegerField()

    class Meta:
        db_table = 'stock_movements'
        ordering = ['-created_at']


class PurchaseOrder(BaseModel):
    STATUS_CHOICES = [
        ('draft', 'Draft'), ('sent', 'Sent to Supplier'), ('received', 'Fully Received'),
        ('partial', 'Partially Received'), ('cancelled', 'Cancelled'),
    ]
    po_number = models.CharField(max_length=30, unique=True)
    supplier = models.ForeignKey(Supplier, on_delete=models.CASCADE)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    order_date = models.DateField(auto_now_add=True)
    expected_delivery_date = models.DateField(null=True, blank=True)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    class Meta:
        db_table = 'purchase_orders'
        ordering = ['-order_date']


class PurchaseOrderItem(models.Model):
    purchase_order = models.ForeignKey(PurchaseOrder, on_delete=models.CASCADE, related_name='items')
    item = models.ForeignKey(Item, on_delete=models.CASCADE)
    quantity_ordered = models.PositiveIntegerField()
    quantity_received = models.PositiveIntegerField(default=0)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    def save(self, *args, **kwargs):
        self.total_price = self.quantity_ordered * self.unit_price
        super().save(*args, **kwargs)

    class Meta:
        db_table = 'purchase_order_items'
