"""
Celery Application Configuration — MEDCARE HMS
"""
import os
from celery import Celery
from celery.schedules import crontab

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')

app = Celery('hms')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()

# ─── Periodic Task Schedule ────────────────────────────────────────────────────
app.conf.beat_schedule = {
    # Daily: Reset OPD queue at 8AM PKT
    'reset-opd-queue-daily': {
        'task': 'apps.appointments.tasks.reset_opd_queue',
        'schedule': crontab(hour=8, minute=0),
    },
    # Every 30 min: Check appointment reminders
    'send-appointment-reminders': {
        'task': 'apps.appointments.tasks.send_appointment_reminders',
        'schedule': crontab(minute='*/30'),
    },
    # Daily: Check low stock
    'check-low-stock-pharmacy': {
        'task': 'apps.pharmacy.tasks.check_low_stock',
        'schedule': crontab(hour=9, minute=0),
    },
    # Daily: Check inventory low stock
    'check-low-stock-inventory': {
        'task': 'apps.inventory.tasks.check_low_stock',
        'schedule': crontab(hour=9, minute=15),
    },
    # Daily: Check overdue invoices
    'check-overdue-invoices': {
        'task': 'apps.billing.tasks.mark_overdue_invoices',
        'schedule': crontab(hour=0, minute=0),
    },
    # Monthly: Generate payroll (1st of each month at midnight)
    'generate-monthly-payroll': {
        'task': 'apps.hr.tasks.generate_monthly_payroll',
        'schedule': crontab(hour=0, minute=0, day_of_month=1),
    },
    # Daily: Clean up expired drug batches alert
    'check-expiring-drugs': {
        'task': 'apps.pharmacy.tasks.alert_expiring_drugs',
        'schedule': crontab(hour=8, minute=30),
    },
    # Notifications: Daily drug batch expiry alert (30-day window)
    'notif-expiring-drug-batches': {
        'task': 'apps.notifications.tasks.check_expiring_drug_batches',
        'schedule': crontab(hour=8, minute=0),
    },
    # Notifications: Daily low drug stock check
    'notif-low-drug-stock': {
        'task': 'apps.notifications.tasks.check_low_drug_stock',
        'schedule': crontab(hour=9, minute=0),
    },
    # Notifications: Hourly bed occupancy check
    'notif-bed-occupancy': {
        'task': 'apps.notifications.tasks.check_bed_occupancy',
        'schedule': crontab(minute=0),  # every hour
    },
}

app.conf.task_routes = {
    'apps.appointments.tasks.*': {'queue': 'notifications'},
    'apps.billing.tasks.*': {'queue': 'default'},
    'apps.hr.tasks.*': {'queue': 'reports'},
    'apps.analytics.tasks.*': {'queue': 'reports'},
}


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    print(f'Request: {self.request!r}')
