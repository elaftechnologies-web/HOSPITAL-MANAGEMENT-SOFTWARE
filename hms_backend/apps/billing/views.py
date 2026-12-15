"""
Billing Views
"""
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q
from django.db import transaction
from django.utils import timezone
from .models import Invoice, InvoiceItem, Payment, ServiceCharge
from .serializers import (
    InvoiceListSerializer, InvoiceDetailSerializer, InvoiceCreateSerializer,
    ServiceChargeSerializer, RecordPaymentSerializer, PaymentSerializer
)


class ServiceChargeViewSet(viewsets.ModelViewSet):
    queryset = ServiceCharge.objects.filter(is_active=True)
    serializer_class = ServiceChargeSerializer
    permission_classes = [permissions.IsAuthenticated]


class InvoiceViewSet(viewsets.ModelViewSet):
    """
    CRUD for Billing Invoices & Payments.
    GET    /billing/invoices/                      → List invoices with search & status filters
    POST   /billing/invoices/                      → Generate new invoice for patient
    GET    /billing/invoices/{id}/                 → Invoice detail with line items & payment history
    PUT    /billing/invoices/{id}/                 → Update invoice
    DELETE /billing/invoices/{id}/                 → Cancel invoice
    POST   /billing/invoices/{id}/record_payment/  → Process payment (full/partial)
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Invoice.objects.select_related('patient', 'created_by').prefetch_related('items', 'payments').all()

        # Search filter
        search = self.request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(invoice_number__icontains=search) |
                Q(patient__first_name__icontains=search) |
                Q(patient__last_name__icontains=search) |
                Q(patient__mrn__icontains=search)
            )

        # Status filter
        status_val = self.request.query_params.get('status', None)
        if status_val:
            qs = qs.filter(status=status_val)

        return qs.order_by('-created_at')

    def get_serializer_class(self):
        if self.action == 'list':
            return InvoiceListSerializer
        if self.action == 'create':
            return InvoiceCreateSerializer
        return InvoiceDetailSerializer

    @action(detail=True, methods=['post'])
    def record_payment(self, request, pk=None):
        """Record full or partial payment against invoice."""
        invoice = self.get_object()
        serializer = RecordPaymentSerializer(data=request.data, context={'invoice': invoice, 'request': request})
        serializer.is_valid(raise_exception=True)

        pay_amount = serializer.validated_data['amount']
        method = serializer.validated_data['payment_method']
        txn_id = serializer.validated_data.get('transaction_id', '')
        notes = serializer.validated_data.get('notes', '')

        with transaction.atomic():
            payment = Payment.objects.create(
                invoice=invoice,
                amount=pay_amount,
                payment_method=method,
                transaction_id=txn_id,
                notes=notes,
                status='completed',
                paid_at=timezone.now(),
                received_by=request.user if request.user.is_authenticated else None
            )

            invoice.paid_amount += pay_amount
            invoice.balance = invoice.total_amount - invoice.paid_amount

            if invoice.balance <= 0:
                invoice.status = 'paid'
                invoice.balance = 0
            else:
                invoice.status = 'partial'

            invoice.save()

            return Response({
                'message': f"Payment of PKR {pay_amount} recorded successfully",
                'status': invoice.status,
                'balance_due': invoice.balance,
                'payment': PaymentSerializer(payment).data
            })
