"""
Management command: Create default roles on fresh deployment
"""
from django.core.management.base import BaseCommand
from apps.authentication.models import Role


class Command(BaseCommand):
    help = 'Creates default HMS roles if they do not exist'

    ROLES = [
        ('SUPER_ADMIN', 'Full system access across all hospitals and modules'),
        ('ADMIN', 'Hospital-level administrator with full module access'),
        ('DOCTOR', 'Clinical access: patients, prescriptions, lab requests, EMR'),
        ('NURSE', 'Nursing access: vitals, ward notes, medication administration'),
        ('RECEPTIONIST', 'Front desk: patient registration, appointments, basic billing'),
        ('PHARMACIST', 'Pharmacy: drug management, prescription dispensing'),
        ('LAB_TECHNICIAN', 'Laboratory: test requests, sample collection, report entry'),
        ('HR_OFFICER', 'Human resources: staff management, attendance, payroll'),
        ('ACCOUNTANT', 'Finance: billing, payments, financial reports'),
        ('PATIENT', 'Self-service: own records, appointments, invoices'),
    ]

    def handle(self, *args, **options):
        created_count = 0
        for role_name, description in self.ROLES:
            role, created = Role.objects.get_or_create(
                name=role_name,
                defaults={'description': description}
            )
            if created:
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f'  ✅ Created role: {role_name}'))
            else:
                self.stdout.write(f'  ⏭️  Role already exists: {role_name}')

        self.stdout.write(
            self.style.SUCCESS(
                f'\n✅ Done! {created_count} new roles created, {len(self.ROLES) - created_count} already existed.'
            )
        )
