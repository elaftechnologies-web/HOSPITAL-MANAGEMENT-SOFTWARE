from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from apps.authentication.models import Role, UserRole

User = get_user_model()

class Command(BaseCommand):
    help = 'Creates or updates root Super Admin user account (superadmin@medcare.com).'

    def handle(self, *args, **options):
        email = 'superadmin@medcare.com'
        password = 'SuperAdmin123!'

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

        if created:
            self.stdout.write(self.style.SUCCESS(f"Successfully created Super Admin account: {email} / {password}"))
        else:
            self.stdout.write(self.style.SUCCESS(f"Successfully updated Super Admin account password: {email} / {password}"))
