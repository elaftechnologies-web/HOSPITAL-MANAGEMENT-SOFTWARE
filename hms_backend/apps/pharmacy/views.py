"""
Pharmacy Views
"""
from decimal import Decimal
import random
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import models
from django.db.models import Q, F, Sum
from django.db import transaction
from django.utils import timezone
from datetime import timedelta
from apps.patients.models import Patient
from .models import (
    DrugCategory, Drug, DrugBatch, Prescription, StockAdjustment,
    PharmacySale, PharmacySaleItem
)
from .serializers import (
    DrugCategorySerializer, DrugListSerializer, DrugDetailSerializer,
    DrugCreateUpdateSerializer, DrugBatchSerializer, DispenseSerializer,
    PrescriptionSerializer, StockAdjustmentSerializer, PharmacySaleSerializer,
    POSCheckoutSerializer
)


class DrugCategoryViewSet(viewsets.ModelViewSet):
    queryset = DrugCategory.objects.all()
    serializer_class = DrugCategorySerializer
    permission_classes = [permissions.IsAuthenticated]


class DrugViewSet(viewsets.ModelViewSet):
    """
    CRUD for Drug Inventory.
    GET    /pharmacy/medicines/               → List with search, low_stock, expiring_soon filters
    POST   /pharmacy/medicines/               → Add new medicine & initial batch
    GET    /pharmacy/medicines/{id}/          → Detail with batches
    PUT    /pharmacy/medicines/{id}/          → Update medicine
    DELETE /pharmacy/medicines/{id}/          → Soft delete / Deactivate
    POST   /pharmacy/medicines/{id}/dispense/ → Dispense medicine & deduct stock
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Drug.objects.select_related('category').prefetch_related('batches').filter(is_active=True)

        # Search filter
        search = (self.request.query_params.get('search') or self.request.query_params.get('q') or '').strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search) |
                Q(generic_name__icontains=search) |
                Q(brand_name__icontains=search) |
                Q(manufacturer__icontains=search) |
                Q(category__name__icontains=search)
            )

        # Category filter
        cat_id = self.request.query_params.get('category', None)
        if cat_id:
            qs = qs.filter(category_id=cat_id)

        # Low Stock filter
        low_stock = self.request.query_params.get('low_stock', None)
        if low_stock == 'true':
            # Medicines where total stock <= reorder_level
            drug_ids = []
            for drug in qs:
                if drug.total_stock <= drug.reorder_level:
                    drug_ids.append(drug.id)
            qs = qs.filter(id__in=drug_ids)

        # Expiring Soon filter (within 30 days)
        expiring_soon = self.request.query_params.get('expiring_soon', None)
        if expiring_soon == 'true':
            thirty_days = timezone.now().date() + timedelta(days=30)
            qs = qs.filter(
                batches__expiry_date__lte=thirty_days,
                batches__expiry_date__gte=timezone.now().date(),
                batches__quantity_available__gt=0
            ).distinct()

        return qs.order_by('name')

    def get_serializer_class(self):
        if self.action == 'list':
            return DrugListSerializer
        if self.action in ['create', 'update', 'partial_update']:
            return DrugCreateUpdateSerializer
        return DrugDetailSerializer

    @action(detail=True, methods=['post'])
    def dispense(self, request, pk=None):
        """Dispense medicine and deduct stock from available batches."""
        drug = self.get_object()
        serializer = DispenseSerializer(data=request.data, context={'drug': drug, 'request': request})
        serializer.is_validate_or_400 = serializer.is_valid(raise_exception=True)

        qty_to_dispense = serializer.validated_data['quantity']

        with transaction.atomic():
            batches = drug.batches.filter(
                expiry_date__gt=timezone.now().date(),
                quantity_available__gt=0
            ).order_by('expiry_date')

            remaining = qty_to_dispense
            for batch in batches:
                if remaining <= 0:
                    break
                deduct = min(remaining, batch.quantity_available)
                batch.quantity_available -= deduct
                batch.save()
                remaining -= deduct

            return Response({
                'message': f"Successfully dispensed {qty_to_dispense} units of {drug.name}",
                'remaining_stock': drug.total_stock
            })

    @action(detail=True, methods=['get'])
    def batches(self, request, pk=None):
        """List active batches for medicine."""
        drug = self.get_object()
        batches = drug.batches.filter(quantity_available__gt=0).order_by('expiry_date')
        serializer = DrugBatchSerializer(batches, many=True)
        return Response(serializer.data)


class PrescriptionViewSet(viewsets.ModelViewSet):
    """ViewSet for electronic prescriptions."""
    queryset = Prescription.objects.all().select_related('patient', 'doctor').prefetch_related('items__drug')
    serializer_class = PrescriptionSerializer
    permission_classes = [permissions.IsAuthenticated]


class DrugBatchViewSet(viewsets.ModelViewSet):
    """Purchase entry and Batch management."""
    queryset = DrugBatch.objects.all().select_related('drug')
    serializer_class = DrugBatchSerializer
    permission_classes = [permissions.IsAuthenticated]


class StockAdjustmentViewSet(viewsets.ModelViewSet):
    """Stock adjustment logging for damaged/expired removals."""
    queryset = StockAdjustment.objects.all().select_related('drug', 'batch', 'adjusted_by')
    serializer_class = StockAdjustmentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        with transaction.atomic():
            adj = serializer.save(adjusted_by=self.request.user)
            if adj.batch:
                adj.batch.quantity_available = max(0, adj.batch.quantity_available - adj.quantity_removed)
                adj.batch.save()


class PharmacyPOSViewSet(viewsets.ViewSet):
    """POS Counter Billing ViewSet."""
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def sales_history(self, request):
        sales = PharmacySale.objects.all().prefetch_related('items__drug')[:50]
        return Response(PharmacySaleSerializer(sales, many=True).data)

    @action(detail=False, methods=['post'])
    def checkout(self, request):
        serializer = POSCheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        items_data = data['items']
        if not items_data:
            return Response({'detail': 'Cart is empty! Add at least one medicine.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            # 1. Validate stock for every item before deducting
            for item in items_data:
                try:
                    drug = Drug.objects.get(id=item['drug_id'], is_active=True)
                except Drug.DoesNotExist:
                    return Response({'detail': f"Medicine ID {item['drug_id']} not found"}, status=status.HTTP_400_BAD_REQUEST)

                if drug.total_stock < item['quantity']:
                    return Response({
                        'detail': f"Insufficient stock for '{drug.name}'. Total Available: {drug.total_stock} units, Requested: {item['quantity']} units."
                    }, status=status.HTTP_400_BAD_REQUEST)

            # 2. Create Sale Record
            invoice_num = f"POS-{timezone.now().strftime('%Y%m%d')}-{random.randint(1000, 9999)}"
            patient_obj = None
            if data.get('patient_id'):
                try:
                    patient_obj = Patient.objects.get(id=data['patient_id'])
                except Patient.DoesNotExist:
                    pass

            sale = PharmacySale.objects.create(
                invoice_number=invoice_num,
                customer_name=data.get('customer_name') or (patient_obj.full_name if patient_obj else 'Walk-in Customer'),
                patient=patient_obj,
                payment_method=data.get('payment_method', 'cash'),
                discount_amount=data.get('discount_amount', 0),
                notes=data.get('notes', ''),
                cashier=request.user
            )

            subtotal = Decimal('0.00')
            for item in items_data:
                drug = Drug.objects.get(id=item['drug_id'])
                req_qty = item['quantity']
                unit_price = Decimal(str(item['unit_price']))
                line_total = req_qty * unit_price
                subtotal += line_total

                # Deduct stock from earliest expiring batches
                batches = drug.batches.filter(
                    expiry_date__gt=timezone.now().date(),
                    quantity_available__gt=0
                ).order_by('expiry_date')

                remaining = req_qty
                last_batch = None
                for b in batches:
                    if remaining <= 0:
                        break
                    deduct = min(remaining, b.quantity_available)
                    b.quantity_available -= deduct
                    b.save()
                    remaining -= deduct
                    last_batch = b

                PharmacySaleItem.objects.create(
                    sale=sale,
                    drug=drug,
                    batch=last_batch,
                    quantity=req_qty,
                    unit_price=unit_price,
                    total_price=line_total
                )

            sale.subtotal = subtotal
            disc = Decimal(str(data.get('discount_amount', 0)))
            sale.grand_total = max(Decimal('0.00'), subtotal - disc)
            sale.save()

            return Response({
                'message': f"Sale POS Invoice {invoice_num} completed!",
                'sale': PharmacySaleSerializer(sale).data
            }, status=status.HTTP_201_CREATED)


class PrescriptionViewSet(viewsets.ModelViewSet):
    """
    CRUD and Dispense ViewSet for Prescriptions.
    """
    queryset = Prescription.objects.select_related('patient', 'doctor', 'doctor__user').prefetch_related('items__drug').all()
    serializer_class = PrescriptionSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=True, methods=['post'])
    def dispense(self, request, pk=None):
        """Mark prescription dispensed, deduct drug stock, and trigger patient visit cascade check."""
        rx = self.get_object()

        with transaction.atomic():
            for item in rx.items.all():
                drug = item.drug
                req_qty = item.quantity_prescribed

                # Deduct stock from available batches
                batches = drug.batches.filter(
                    expiry_date__gt=timezone.now().date(),
                    quantity_available__gt=0
                ).order_by('expiry_date')

                remaining = req_qty
                for b in batches:
                    if remaining <= 0:
                        break
                    deduct = min(remaining, b.quantity_available)
                    b.quantity_available -= deduct
                    b.save()
                    remaining -= deduct

                item.is_dispensed = True
                item.save()

            rx.status = 'dispensed'
            rx.save()

            # Cascade visit status check
            for visit in rx.visits.all():
                visit.check_and_update_cascade_status(user=request.user)

        return Response({'message': 'Prescription dispensed successfully & stock updated.', 'prescription': PrescriptionSerializer(rx).data})


class PharmacyReportsViewSet(viewsets.ViewSet):
    """Analytics & POS Reports API ViewSet."""
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'])
    def summary(self, request):
        today = timezone.now().date()
        month_start = today.replace(day=1)

        today_sales = PharmacySale.objects.filter(created_at__date=today).aggregate(
            total=Sum('grand_total'), count=models.Count('id')
        )
        monthly_sales = PharmacySale.objects.filter(created_at__date__gte=month_start).aggregate(
            total=Sum('grand_total'), count=models.Count('id')
        )

        total_drugs = Drug.objects.filter(is_active=True).count()
        low_stock_count = sum(1 for d in Drug.objects.filter(is_active=True) if d.total_stock <= d.reorder_level)
        thirty_days = today + timedelta(days=30)
        expiring_soon_count = DrugBatch.objects.filter(
            expiry_date__lte=thirty_days, expiry_date__gte=today, quantity_available__gt=0
        ).count()

        valuation_math = sum(
            (b.quantity_available * b.purchase_price) for b in DrugBatch.objects.filter(quantity_available__gt=0)
        )

        return Response({
            'today_sales': today_sales['total'] or 0,
            'today_orders': today_sales['count'] or 0,
            'monthly_sales': monthly_sales['total'] or 0,
            'monthly_orders': monthly_sales['count'] or 0,
            'total_medicines': total_drugs,
            'low_stock_count': low_stock_count,
            'expiring_soon_count': expiring_soon_count,
            'stock_valuation_pkr': float(valuation_math),
        })

    @action(detail=False, methods=['get'])
    def bestsellers(self, request):
        items = PharmacySaleItem.objects.values('drug__id', 'drug__name', 'drug__brand_name', 'drug__manufacturer')\
            .annotate(total_qty=Sum('quantity'), total_revenue=Sum('total_price'))\
            .order_by('-total_qty')[:10]
        return Response(items)

    @action(detail=False, methods=['get'])
    def expiries(self, request):
        days = int(request.query_params.get('days', 60))
        target_date = timezone.now().date() + timedelta(days=days)
        batches = DrugBatch.objects.filter(
            expiry_date__lte=target_date, quantity_available__gt=0
        ).select_related('drug').order_by('expiry_date')
        return Response(DrugBatchSerializer(batches, many=True).data)
