"""
Notification Celery Tasks — Periodic alerts for time-based conditions.
"""
import logging
from celery import shared_task
from django.utils import timezone
from datetime import timedelta

logger = logging.getLogger(__name__)


@shared_task(name="apps.notifications.tasks.check_expiring_drug_batches")
def check_expiring_drug_batches():
    """Daily: Alert pharmacists about drug batches expiring within 30 days."""
    from apps.pharmacy.models import DrugBatch
    from apps.authentication.models import Role
    from .service import notify_role

    threshold_date = timezone.now().date() + timedelta(days=30)
    batches = DrugBatch.objects.filter(
        expiry_date__lte=threshold_date,
        expiry_date__gte=timezone.now().date(),
        quantity_available__gt=0,
        is_active=True,
    ).select_related("drug")

    count = 0
    for batch in batches:
        days_left = (batch.expiry_date - timezone.now().date()).days
        notify_role(
            role_name=Role.PHARMACIST,
            category="pharmacy",
            title=f"Drug Expiry Alert: {batch.drug.name}",
            message=(
                f"{batch.drug.name} (Batch {batch.batch_number}) "
                f"expires in {days_left} day(s) — {batch.quantity_available} units remaining."
            ),
            priority="urgent" if days_left <= 7 else "normal",
            link="/admin/pharmacy/batches",
            idempotency_key=f"expiry_{batch.id}_{batch.expiry_date}",
            extra={
                "batch_id": str(batch.id),
                "drug_name": batch.drug.name,
                "days_left": days_left,
            },
        )
        count += 1
    logger.info(f"check_expiring_drug_batches: {count} expiry alerts sent")
    return count


@shared_task(name="apps.notifications.tasks.check_low_drug_stock")
def check_low_drug_stock():
    """Daily: Alert pharmacists about drugs below reorder level."""
    from apps.pharmacy.models import Drug
    from apps.authentication.models import Role
    from .service import notify_role

    low_drugs = [d for d in Drug.objects.filter(is_active=True) if d.total_stock <= d.reorder_level]
    count = 0
    for drug in low_drugs:
        stock = drug.total_stock
        priority = "critical" if stock == 0 else "urgent"
        notify_role(
            role_name=Role.PHARMACIST,
            category="pharmacy",
            title=f"{'OUT OF STOCK' if stock == 0 else 'Low Stock'}: {drug.name}",
            message=(
                f"{drug.name} stock is critically low: {stock} units "
                f"(reorder level: {drug.reorder_level})."
            ),
            priority=priority,
            link="/admin/pharmacy/drugs",
            idempotency_key=f"lowstock_{drug.id}_{timezone.now().date()}",
            extra={"drug_id": str(drug.id), "current_stock": stock, "reorder_level": drug.reorder_level},
        )
        count += 1
    logger.info(f"check_low_drug_stock: {count} low-stock alerts sent")
    return count


@shared_task(name="apps.notifications.tasks.check_bed_occupancy")
def check_bed_occupancy():
    """Hourly: Alert admin if bed occupancy exceeds 85%."""
    from apps.inpatient.models import Ward, Bed
    from .service import notify_admin

    total = Bed.objects.filter(is_active=True).count()
    if total == 0:
        return 0

    occupied = Bed.objects.filter(is_active=True, is_occupied=True).count()
    occupancy_pct = int((occupied / total) * 100)

    if occupancy_pct >= 85:
        priority = "critical" if occupancy_pct >= 95 else "urgent"
        notify_admin(
            category="admin",
            title=f"High Bed Occupancy: {occupancy_pct}%",
            message=(
                f"Hospital bed occupancy is at {occupancy_pct}% "
                f"({occupied}/{total} beds occupied). Immediate action may be needed."
            ),
            priority=priority,
            link="/admin/inpatient",
            idempotency_key=f"bed_occupancy_{occupancy_pct}_{timezone.now().strftime('%Y-%m-%d-%H')}",
        )
        logger.info(f"check_bed_occupancy: {occupancy_pct}% — alert sent")
    return occupancy_pct
