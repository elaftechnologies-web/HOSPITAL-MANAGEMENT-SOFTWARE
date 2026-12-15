import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

from apps.authentication.models import User
from django.db.models import Q

print("=== TESTING USER MANAGEMENT FILTERS ===")

try:
    qs = User.objects.select_related('custom_role').prefetch_related('roles', 'staff_profile__department').order_by('-created_at')
    
    # Test search filter
    search = "a"
    qs_search = qs.filter(
        Q(email__icontains=search) |
        Q(first_name__icontains=search) |
        Q(last_name__icontains=search) |
        Q(phone__icontains=search)
    )
    print("Search 'a' count:", qs_search.count())

    # Test role filter
    role_filter = "DOCTOR"
    qs_role = qs.filter(Q(roles__name=role_filter) | Q(custom_role__name=role_filter)).distinct()
    print("Role 'DOCTOR' count:", qs_role.count())

    # Test status filter
    qs_active = qs.filter(is_active=True)
    print("Active users count:", qs_active.count())

    print("[SUCCESS] ALL USER MANAGEMENT FILTERS ARE VALID!")

except Exception as e:
    import traceback
    traceback.print_exc()
