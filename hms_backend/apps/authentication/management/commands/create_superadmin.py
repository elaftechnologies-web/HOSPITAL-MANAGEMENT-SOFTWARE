import os
from django.core.management.base import BaseCommand
from django.core.management.base import CommandError
from django.contrib.auth import get_user_model
from apps.authentication.models import Role, UserRole

User = get_user_model()

class Command(BaseCommand):
    help = 'Creates or updates root Super Admin user account (superadmin@medcare.com).'

    def handle(self, *args, **options):
        email = 'superadmin@medcare.com'
        password = os.environ.get('SUPERADMIN_PASSWORD', '')
        if not password:
            raise CommandError('SUPERADMIN_PASSWORD must be set to create or update the super admin.')

        super_role, _ = Role.objects.get_or_create(
            name=Role.SUPER_ADMIN,
            defaults={'description': 'Root Super Admin with full system access'}
        )

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                'first_name': 'System',
                'last_name': 'Super Admin',
                'is_staff': True,
                'is_superuser': True,
                'is_active': True,
                'must_change_password': False
            }
        )

        user.set_password(password)
        user.is_staff = True
        user.is_superuser = True
        user.is_active = True
        user.save()

        UserRole.objects.get_or_create(
            user=user,
            role=super_role,
            defaults={'is_primary': True}
        )

        action = 'created' if created else 'updated'
        self.stdout.write(self.style.SUCCESS(f"Super Admin account {action}: {email}"))
