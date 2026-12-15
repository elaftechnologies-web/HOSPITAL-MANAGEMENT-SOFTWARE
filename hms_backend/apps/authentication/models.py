"""
Authentication Models — Custom User, Roles, Dynamic Permissions, Audit Log
"""
import uuid
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from apps.core.models import TimeStampedModel


# ─── Module / Permission Constants ────────────────────────────────────────────
MODULE_CHOICES = [
    ('patients',        'Patients'),
    ('appointments',    'Appointments'),
    ('doctors',         'Doctors'),
    ('pharmacy',        'Pharmacy'),
    ('laboratory',      'Laboratory'),
    ('radiology',       'Radiology'),
    ('blood_bank',      'Blood Bank'),
    ('billing',         'Billing'),
    ('ward_bed',        'Ward/Bed Management'),
    ('ot',              'OT Management'),
    ('emergency',       'Emergency'),
    ('ipd',             'IPD'),
    ('hr_payroll',      'HR/Payroll'),
    ('reports',         'Reports'),
    ('user_management', 'User Management'),
    ('attendance',      'Staff Attendance (Manual Entry)'),
]

MODULE_KEYS = [m[0] for m in MODULE_CHOICES]

# Roles whose permission matrix cannot be edited or deleted
PROTECTED_ROLE_NAMES = ['SUPER_ADMIN', 'ADMIN']


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        return self.create_user(email, password, **extra_fields)


class Role(models.Model):
    SUPER_ADMIN = 'SUPER_ADMIN'
    ADMIN = 'ADMIN'
    DOCTOR = 'DOCTOR'
    NURSE = 'NURSE'
    RECEPTIONIST = 'RECEPTIONIST'
    PHARMACIST = 'PHARMACIST'
    LAB_TECHNICIAN = 'LAB_TECHNICIAN'
    HR_OFFICER = 'HR_OFFICER'
    ACCOUNTANT = 'ACCOUNTANT'
    PATIENT = 'PATIENT'

    ROLE_CHOICES = [
        (SUPER_ADMIN, 'Super Admin'),
        (ADMIN, 'Admin'),
        (DOCTOR, 'Doctor'),
        (NURSE, 'Nurse'),
        (RECEPTIONIST, 'Receptionist'),
        (PHARMACIST, 'Pharmacist'),
        (LAB_TECHNICIAN, 'Lab Technician'),
        (HR_OFFICER, 'HR Officer'),
        (ACCOUNTANT, 'Accountant'),
        (PATIENT, 'Patient'),
    ]

    name = models.CharField(max_length=50, choices=ROLE_CHOICES, unique=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.get_name_display()

    @property
    def is_protected(self):
        """Admin and Super Admin permissions cannot be edited."""
        return self.name in PROTECTED_ROLE_NAMES

    class Meta:
        db_table = 'roles'


class RolePermission(models.Model):
    """
    Granular permission matrix: one row per (role, module).
    Controls what built-in roles can do in each system module.
    """
    role = models.ForeignKey(Role, on_delete=models.CASCADE, related_name='permissions')
    module = models.CharField(max_length=50, choices=MODULE_CHOICES)
    can_view = models.BooleanField(default=False)
    can_create = models.BooleanField(default=False)
    can_edit = models.BooleanField(default=False)
    can_delete = models.BooleanField(default=False)

    class Meta:
        db_table = 'role_permissions'
        unique_together = ['role', 'module']
        ordering = ['role', 'module']

    def __str__(self):
        actions = [a for a, v in [('view', self.can_view), ('create', self.can_create),
                                   ('edit', self.can_edit), ('delete', self.can_delete)] if v]
        return f"{self.role.name} → {self.module}: [{', '.join(actions) or 'none'}]"


class CustomRole(models.Model):
    """
    Admin-created dynamic roles (e.g., "Senior Nurse", "OT Technician").
    Maps to a base built-in role to determine which portal to use for routing.
    """
    BASE_ROLE_CHOICES = [
        ('DOCTOR',         'Doctor Portal'),
        ('NURSE',          'Doctor Portal (Nurse view)'),
        ('RECEPTIONIST',   'Reception Portal'),
        ('PHARMACIST',     'Pharmacy Portal'),
        ('LAB_TECHNICIAN', 'Lab Portal'),
        ('ADMIN',          'Admin Portal'),
    ]

    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    base_role = models.CharField(
        max_length=50,
        choices=BASE_ROLE_CHOICES,
        default='NURSE',
        help_text="Which portal this custom role uses for routing"
    )
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        'authentication.User',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='created_roles'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'custom_roles'
        ordering = ['name']

    def __str__(self):
        return self.name


class CustomRolePermission(models.Model):
    """Permission matrix for admin-created custom roles."""
    custom_role = models.ForeignKey(CustomRole, on_delete=models.CASCADE, related_name='permissions')
    module = models.CharField(max_length=50, choices=MODULE_CHOICES)
    can_view = models.BooleanField(default=False)
    can_create = models.BooleanField(default=False)
    can_edit = models.BooleanField(default=False)
    can_delete = models.BooleanField(default=False)

    class Meta:
        db_table = 'custom_role_permissions'
        unique_together = ['custom_role', 'module']
        ordering = ['custom_role', 'module']

    def __str__(self):
        return f"{self.custom_role.name} → {self.module}"


class User(AbstractBaseUser, PermissionsMixin, TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, db_index=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20, blank=True)
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    roles = models.ManyToManyField(Role, through='UserRole', through_fields=('user', 'role'), related_name='users')
    # Optional: link to a custom (dynamic) role created by admin
    custom_role = models.ForeignKey(
        CustomRole,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='users'
    )
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    last_login_ip = models.GenericIPAddressField(null=True, blank=True)
    must_change_password = models.BooleanField(default=False)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.email

    def get_full_name(self):
        return self.full_name

    def has_role(self, role_name):
        return self.roles.filter(name=role_name).exists()

    def is_admin(self):
        """Checks if user has admin-level access (bypasses permission checks)."""
        return (
            self.is_superuser or
            self.roles.filter(name__in=[Role.SUPER_ADMIN, Role.ADMIN]).exists()
        )

    def get_primary_role(self):
        role = self.userrole_set.filter(is_primary=True).first()
        if role:
            return role.role
        first = self.userrole_set.first()
        if first:
            return first.role
        if self.is_superuser:
            super_role, _ = Role.objects.get_or_create(name=Role.SUPER_ADMIN, defaults={'description': 'Super Admin'})
            return super_role
        return None

    def get_permissions_map(self):
        """
        Returns {module: {can_view, can_create, can_edit, can_delete}} for this user.
        - Admin/SuperAdmin: all True (short-circuit)
        - Custom role: use CustomRolePermission table
        - Built-in role: use RolePermission table
        """
        # Admins always have all permissions
        if self.is_admin():
            return {
                module: {'can_view': True, 'can_create': True, 'can_edit': True, 'can_delete': True}
                for module in MODULE_KEYS
            }

        perms_map = {
            module: {'can_view': False, 'can_create': False, 'can_edit': False, 'can_delete': False}
            for module in MODULE_KEYS
        }

        # Custom role takes priority
        if self.custom_role_id:
            for perm in CustomRolePermission.objects.filter(custom_role_id=self.custom_role_id):
                if perm.module in perms_map:
                    perms_map[perm.module] = {
                        'can_view':   perm.can_view,
                        'can_create': perm.can_create,
                        'can_edit':   perm.can_edit,
                        'can_delete': perm.can_delete,
                    }
            return perms_map

        # Built-in role: union of all granted permissions
        primary_role = self.get_primary_role()
        if primary_role:
            for perm in RolePermission.objects.filter(role=primary_role):
                if perm.module in perms_map:
                    existing = perms_map[perm.module]
                    perms_map[perm.module] = {
                        'can_view':   existing['can_view']   or perm.can_view,
                        'can_create': existing['can_create'] or perm.can_create,
                        'can_edit':   existing['can_edit']   or perm.can_edit,
                        'can_delete': existing['can_delete'] or perm.can_delete,
                    }

        return perms_map

    def __str__(self):
        return f"{self.full_name} <{self.email}>"

    class Meta:
        db_table = 'auth_users'


class UserRole(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    role = models.ForeignKey(Role, on_delete=models.CASCADE)
    department = models.ForeignKey(
        'staff.Department', null=True, blank=True, on_delete=models.SET_NULL
    )
    is_primary = models.BooleanField(default=False)
    assigned_at = models.DateTimeField(auto_now_add=True)
    assigned_by = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.SET_NULL, related_name='role_assignments'
    )

    class Meta:
        db_table = 'user_roles'
        unique_together = ['user', 'role']


class AuditLog(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(User, null=True, blank=True, on_delete=models.SET_NULL)
    method = models.CharField(max_length=10)
    path = models.TextField()
    status_code = models.IntegerField()
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'audit_logs'
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['user', '-timestamp']),
            models.Index(fields=['path', '-timestamp']),
        ]


class UserManagementAuditLog(models.Model):
    """Audit logging for Super Admin User Management actions."""
    ACTION_CHOICES = [
        ('USER_CREATED', 'User Created'),
        ('USER_EDITED', 'User Edited'),
        ('USER_DEACTIVATED', 'User Deactivated'),
        ('USER_ACTIVATED', 'User Activated'),
        ('USER_PASSWORD_RESET', 'Password Reset'),
        ('USER_DELETED', 'User Deleted'),
    ]

    performed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='admin_user_actions')
    target_user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='user_management_logs')
    target_email = models.CharField(max_length=255)
    action = models.CharField(max_length=50, choices=ACTION_CHOICES)
    details = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'user_management_audit_logs'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.action} on {self.target_email} by {self.performed_by}"
