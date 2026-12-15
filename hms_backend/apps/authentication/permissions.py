"""
Authentication Permissions — Role-Based Access Control (Dynamic Permission Matrix)
"""
from rest_framework.permissions import BasePermission
from .models import Role, RolePermission, CustomRolePermission, PROTECTED_ROLE_NAMES


# ─── Admin / Role Checks ──────────────────────────────────────────────────────

class IsAdminUser(BasePermission):
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(name__in=[Role.SUPER_ADMIN, Role.ADMIN]).exists())


class IsSuperAdminOnly(BasePermission):
    """Enforces that users with Admin or Super Admin role can access User Management APIs."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.is_admin()


class IsDoctor(BasePermission):
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(name=Role.DOCTOR).exists())


class IsNurse(BasePermission):
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(name=Role.NURSE).exists())


class IsReceptionist(BasePermission):
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(name=Role.RECEPTIONIST).exists())


class IsPharmacist(BasePermission):
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(name=Role.PHARMACIST).exists())


class IsLabTechnician(BasePermission):
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(name=Role.LAB_TECHNICIAN).exists())


class IsHROfficer(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return (request.user.is_superuser or
                request.user.roles.filter(name__in=[Role.HR_OFFICER, Role.ADMIN, Role.SUPER_ADMIN]).exists())


class IsAccountant(BasePermission):
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(name__in=[Role.ACCOUNTANT, Role.ADMIN]).exists())


class IsClinicalStaff(BasePermission):
    """Doctor or Nurse"""
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(name__in=[Role.DOCTOR, Role.NURSE]).exists())


class IsAdminOrClinical(BasePermission):
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(
                    name__in=[Role.SUPER_ADMIN, Role.ADMIN, Role.DOCTOR, Role.NURSE]
                ).exists())


class IsAdminOrReceptionist(BasePermission):
    def has_permission(self, request, view):
        return (request.user.is_authenticated and
                request.user.roles.filter(
                    name__in=[Role.SUPER_ADMIN, Role.ADMIN, Role.RECEPTIONIST]
                ).exists())


class IsPatientOwnerOrStaff(BasePermission):
    """Patient can only access their own records; staff can access all."""
    STAFF_ROLES = [Role.SUPER_ADMIN, Role.ADMIN, Role.DOCTOR, Role.NURSE, Role.RECEPTIONIST]

    def has_object_permission(self, request, view, obj):
        if request.user.roles.filter(name__in=self.STAFF_ROLES).exists():
            return True
        if hasattr(obj, 'user'):
            return obj.user == request.user
        if hasattr(obj, 'patient') and hasattr(obj.patient, 'user'):
            return obj.patient.user == request.user
        return False


# ─── Dynamic Module Permission Check ─────────────────────────────────────────

class HasModulePermission(BasePermission):
    """
    Generic permission class for granular module-level access control.

    Usage in views:
        permission_classes = [HasModulePermission]
        required_module = 'patients'
        required_action = 'create'   # 'view' | 'create' | 'edit' | 'delete'

    Admin/SuperAdmin bypass: always returns True.
    """
    required_module = None   # Override in view
    required_action = 'view'  # Default to view check

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        # Admin/SuperAdmin always have access
        if request.user.is_admin():
            return True

        module = getattr(view, 'required_module', self.required_module)
        action = getattr(view, 'required_action', self.required_action)

        if not module:
            return True  # No module specified → allow (backward compat)

        action_field = f'can_{action}'

        # Check custom role first
        if request.user.custom_role_id:
            try:
                perm = CustomRolePermission.objects.get(
                    custom_role_id=request.user.custom_role_id,
                    module=module
                )
                return getattr(perm, action_field, False)
            except CustomRolePermission.DoesNotExist:
                return False

        # Check built-in role
        primary_role = request.user.get_primary_role()
        if not primary_role:
            return False

        try:
            perm = RolePermission.objects.get(role=primary_role, module=module)
            return getattr(perm, action_field, False)
        except RolePermission.DoesNotExist:
            return False


def make_module_permission(module, action='view'):
    """Factory to create a permission class for a specific module+action."""
    class _Perm(HasModulePermission):
        required_module = module
        required_action = action
    _Perm.__name__ = f'Can{action.capitalize()}{module.replace("_", " ").title().replace(" ", "")}'
    return _Perm


# ─── Per-Module Permission Shortcut Classes ────────────────────────────────────

# Patients
CanViewPatients   = make_module_permission('patients', 'view')
CanCreatePatients = make_module_permission('patients', 'create')
CanEditPatients   = make_module_permission('patients', 'edit')
CanDeletePatients = make_module_permission('patients', 'delete')

# Appointments
CanViewAppointments   = make_module_permission('appointments', 'view')
CanCreateAppointments = make_module_permission('appointments', 'create')
CanEditAppointments   = make_module_permission('appointments', 'edit')

# Pharmacy
CanViewPharmacy   = make_module_permission('pharmacy', 'view')
CanCreatePharmacy = make_module_permission('pharmacy', 'create')
CanEditPharmacy   = make_module_permission('pharmacy', 'edit')

# Laboratory
CanViewLaboratory   = make_module_permission('laboratory', 'view')
CanCreateLaboratory = make_module_permission('laboratory', 'create')
CanEditLaboratory   = make_module_permission('laboratory', 'edit')

# Billing
CanViewBilling   = make_module_permission('billing', 'view')
CanCreateBilling = make_module_permission('billing', 'create')
CanEditBilling   = make_module_permission('billing', 'edit')

# IPD
CanViewIPD   = make_module_permission('ipd', 'view')
CanCreateIPD = make_module_permission('ipd', 'create')
CanEditIPD   = make_module_permission('ipd', 'edit')

# Ward/Bed
CanViewWardBed   = make_module_permission('ward_bed', 'view')
CanCreateWardBed = make_module_permission('ward_bed', 'create')
CanEditWardBed   = make_module_permission('ward_bed', 'edit')

# Emergency
CanViewEmergency   = make_module_permission('emergency', 'view')
CanCreateEmergency = make_module_permission('emergency', 'create')
CanEditEmergency   = make_module_permission('emergency', 'edit')

# OT
CanViewOT   = make_module_permission('ot', 'view')
CanCreateOT = make_module_permission('ot', 'create')
CanEditOT   = make_module_permission('ot', 'edit')

# Radiology
CanViewRadiology   = make_module_permission('radiology', 'view')
CanCreateRadiology = make_module_permission('radiology', 'create')
CanEditRadiology   = make_module_permission('radiology', 'edit')

# Blood Bank
CanViewBloodBank   = make_module_permission('blood_bank', 'view')
CanCreateBloodBank = make_module_permission('blood_bank', 'create')
CanEditBloodBank   = make_module_permission('blood_bank', 'edit')

# HR/Payroll
CanViewHRPayroll   = make_module_permission('hr_payroll', 'view')
CanCreateHRPayroll = make_module_permission('hr_payroll', 'create')
CanEditHRPayroll   = make_module_permission('hr_payroll', 'edit')

# Reports
CanViewReports = make_module_permission('reports', 'view')

# User Management
CanViewUserManagement   = make_module_permission('user_management', 'view')
CanCreateUserManagement = make_module_permission('user_management', 'create')
CanEditUserManagement   = make_module_permission('user_management', 'edit')
CanDeleteUserManagement = make_module_permission('user_management', 'delete')

# Staff Attendance Manual Entry
CanManualAttendance = make_module_permission('attendance', 'create')
