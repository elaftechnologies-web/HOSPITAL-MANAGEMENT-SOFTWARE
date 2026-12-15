"""
Management command: seed_role_permissions
Seeds the RolePermission table with sensible defaults for all built-in roles.

Usage:
    python manage.py seed_role_permissions
    python manage.py seed_role_permissions --force  # overwrite existing
"""
from django.core.management.base import BaseCommand
from apps.authentication.models import Role, RolePermission, MODULE_KEYS

ALL_TRUE = {m: {"view": True, "create": True, "edit": True, "delete": True} for m in MODULE_KEYS}

DEFAULTS = {
    "SUPER_ADMIN": ALL_TRUE,
    "ADMIN": ALL_TRUE,
    "DOCTOR": {
        "patients":       {"view": True,  "create": True,  "edit": True,  "delete": False},
        "appointments":   {"view": True,  "create": True,  "edit": True,  "delete": False},
        "doctors":        {"view": True,  "create": False, "edit": False, "delete": False},
        "pharmacy":       {"view": True,  "create": True,  "edit": False, "delete": False},
        "laboratory":     {"view": True,  "create": True,  "edit": True,  "delete": False},
        "radiology":      {"view": True,  "create": True,  "edit": True,  "delete": False},
        "blood_bank":     {"view": True,  "create": False, "edit": False, "delete": False},
        "billing":        {"view": True,  "create": False, "edit": False, "delete": False},
        "ward_bed":       {"view": True,  "create": False, "edit": False, "delete": False},
        "ot":             {"view": True,  "create": True,  "edit": True,  "delete": False},
        "emergency":      {"view": True,  "create": True,  "edit": True,  "delete": False},
        "ipd":            {"view": True,  "create": True,  "edit": True,  "delete": False},
        "hr_payroll":     {"view": False, "create": False, "edit": False, "delete": False},
        "reports":        {"view": True,  "create": False, "edit": False, "delete": False},
        "user_management":{"view": False, "create": False, "edit": False, "delete": False},
    },
    "NURSE": {
        "patients":       {"view": True,  "create": True,  "edit": True,  "delete": False},
        "appointments":   {"view": True,  "create": True,  "edit": False, "delete": False},
        "doctors":        {"view": True,  "create": False, "edit": False, "delete": False},
        "pharmacy":       {"view": True,  "create": False, "edit": False, "delete": False},
        "laboratory":     {"view": True,  "create": True,  "edit": False, "delete": False},
        "radiology":      {"view": True,  "create": False, "edit": False, "delete": False},
        "blood_bank":     {"view": True,  "create": False, "edit": False, "delete": False},
        "billing":        {"view": False, "create": False, "edit": False, "delete": False},
        "ward_bed":       {"view": True,  "create": False, "edit": True,  "delete": False},
        "ot":             {"view": True,  "create": False, "edit": False, "delete": False},
        "emergency":      {"view": True,  "create": True,  "edit": True,  "delete": False},
        "ipd":            {"view": True,  "create": True,  "edit": True,  "delete": False},
        "hr_payroll":     {"view": False, "create": False, "edit": False, "delete": False},
        "reports":        {"view": True,  "create": False, "edit": False, "delete": False},
        "user_management":{"view": False, "create": False, "edit": False, "delete": False},
    },
    "RECEPTIONIST": {
        "patients":       {"view": True,  "create": True,  "edit": True,  "delete": False},
        "appointments":   {"view": True,  "create": True,  "edit": True,  "delete": False},
        "doctors":        {"view": True,  "create": False, "edit": False, "delete": False},
        "pharmacy":       {"view": False, "create": False, "edit": False, "delete": False},
        "laboratory":     {"view": True,  "create": False, "edit": False, "delete": False},
        "radiology":      {"view": True,  "create": False, "edit": False, "delete": False},
        "blood_bank":     {"view": False, "create": False, "edit": False, "delete": False},
        "billing":        {"view": True,  "create": True,  "edit": True,  "delete": False},
        "ward_bed":       {"view": True,  "create": False, "edit": False, "delete": False},
        "ot":             {"view": True,  "create": False, "edit": False, "delete": False},
        "emergency":      {"view": True,  "create": True,  "edit": False, "delete": False},
        "ipd":            {"view": True,  "create": True,  "edit": False, "delete": False},
        "hr_payroll":     {"view": False, "create": False, "edit": False, "delete": False},
        "reports":        {"view": True,  "create": False, "edit": False, "delete": False},
        "user_management":{"view": False, "create": False, "edit": False, "delete": False},
    },
    "PHARMACIST": {
        "patients":       {"view": True,  "create": False, "edit": False, "delete": False},
        "appointments":   {"view": False, "create": False, "edit": False, "delete": False},
        "doctors":        {"view": False, "create": False, "edit": False, "delete": False},
        "pharmacy":       {"view": True,  "create": True,  "edit": True,  "delete": True},
        "laboratory":     {"view": False, "create": False, "edit": False, "delete": False},
        "radiology":      {"view": False, "create": False, "edit": False, "delete": False},
        "blood_bank":     {"view": False, "create": False, "edit": False, "delete": False},
        "billing":        {"view": True,  "create": True,  "edit": False, "delete": False},
        "ward_bed":       {"view": False, "create": False, "edit": False, "delete": False},
        "ot":             {"view": False, "create": False, "edit": False, "delete": False},
        "emergency":      {"view": True,  "create": False, "edit": False, "delete": False},
        "ipd":            {"view": True,  "create": False, "edit": False, "delete": False},
        "hr_payroll":     {"view": False, "create": False, "edit": False, "delete": False},
        "reports":        {"view": True,  "create": False, "edit": False, "delete": False},
        "user_management":{"view": False, "create": False, "edit": False, "delete": False},
    },
    "LAB_TECHNICIAN": {
        "patients":       {"view": True,  "create": False, "edit": False, "delete": False},
        "appointments":   {"view": False, "create": False, "edit": False, "delete": False},
        "doctors":        {"view": False, "create": False, "edit": False, "delete": False},
        "pharmacy":       {"view": False, "create": False, "edit": False, "delete": False},
        "laboratory":     {"view": True,  "create": True,  "edit": True,  "delete": False},
        "radiology":      {"view": True,  "create": True,  "edit": True,  "delete": False},
        "blood_bank":     {"view": True,  "create": True,  "edit": True,  "delete": False},
        "billing":        {"view": True,  "create": True,  "edit": False, "delete": False},
        "ward_bed":       {"view": False, "create": False, "edit": False, "delete": False},
        "ot":             {"view": False, "create": False, "edit": False, "delete": False},
        "emergency":      {"view": True,  "create": False, "edit": False, "delete": False},
        "ipd":            {"view": True,  "create": False, "edit": False, "delete": False},
        "hr_payroll":     {"view": False, "create": False, "edit": False, "delete": False},
        "reports":        {"view": True,  "create": False, "edit": False, "delete": False},
        "user_management":{"view": False, "create": False, "edit": False, "delete": False},
    },
    "HR_OFFICER": {
        "patients":       {"view": False, "create": False, "edit": False, "delete": False},
        "appointments":   {"view": False, "create": False, "edit": False, "delete": False},
        "doctors":        {"view": True,  "create": False, "edit": False, "delete": False},
        "pharmacy":       {"view": False, "create": False, "edit": False, "delete": False},
        "laboratory":     {"view": False, "create": False, "edit": False, "delete": False},
        "radiology":      {"view": False, "create": False, "edit": False, "delete": False},
        "blood_bank":     {"view": False, "create": False, "edit": False, "delete": False},
        "billing":        {"view": False, "create": False, "edit": False, "delete": False},
        "ward_bed":       {"view": False, "create": False, "edit": False, "delete": False},
        "ot":             {"view": False, "create": False, "edit": False, "delete": False},
        "emergency":      {"view": False, "create": False, "edit": False, "delete": False},
        "ipd":            {"view": False, "create": False, "edit": False, "delete": False},
        "hr_payroll":     {"view": True,  "create": True,  "edit": True,  "delete": True},
        "reports":        {"view": True,  "create": False, "edit": False, "delete": False},
        "user_management":{"view": True,  "create": True,  "edit": True,  "delete": False},
    },
    "ACCOUNTANT": {
        "patients":       {"view": True,  "create": False, "edit": False, "delete": False},
        "appointments":   {"view": False, "create": False, "edit": False, "delete": False},
        "doctors":        {"view": False, "create": False, "edit": False, "delete": False},
        "pharmacy":       {"view": True,  "create": False, "edit": False, "delete": False},
        "laboratory":     {"view": True,  "create": False, "edit": False, "delete": False},
        "radiology":      {"view": True,  "create": False, "edit": False, "delete": False},
        "blood_bank":     {"view": False, "create": False, "edit": False, "delete": False},
        "billing":        {"view": True,  "create": True,  "edit": True,  "delete": True},
        "ward_bed":       {"view": True,  "create": False, "edit": False, "delete": False},
        "ot":             {"view": True,  "create": False, "edit": False, "delete": False},
        "emergency":      {"view": False, "create": False, "edit": False, "delete": False},
        "ipd":            {"view": True,  "create": False, "edit": False, "delete": False},
        "hr_payroll":     {"view": True,  "create": False, "edit": False, "delete": False},
        "reports":        {"view": True,  "create": True,  "edit": False, "delete": False},
        "user_management":{"view": False, "create": False, "edit": False, "delete": False},
    },
    "PATIENT": {
        "patients":       {"view": True,  "create": False, "edit": False, "delete": False},
        "appointments":   {"view": True,  "create": True,  "edit": False, "delete": False},
        "doctors":        {"view": True,  "create": False, "edit": False, "delete": False},
        "pharmacy":       {"view": False, "create": False, "edit": False, "delete": False},
        "laboratory":     {"view": True,  "create": False, "edit": False, "delete": False},
        "radiology":      {"view": True,  "create": False, "edit": False, "delete": False},
        "blood_bank":     {"view": False, "create": False, "edit": False, "delete": False},
        "billing":        {"view": True,  "create": False, "edit": False, "delete": False},
        "ward_bed":       {"view": False, "create": False, "edit": False, "delete": False},
        "ot":             {"view": False, "create": False, "edit": False, "delete": False},
        "emergency":      {"view": False, "create": False, "edit": False, "delete": False},
        "ipd":            {"view": True,  "create": False, "edit": False, "delete": False},
        "hr_payroll":     {"view": False, "create": False, "edit": False, "delete": False},
        "reports":        {"view": True,  "create": False, "edit": False, "delete": False},
        "user_management":{"view": False, "create": False, "edit": False, "delete": False},
    },
}


class Command(BaseCommand):
    help = "Seed default role permissions for all built-in roles."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true", help="Overwrite existing permissions")

    def handle(self, *args, **options):
        force = options["force"]
        created_count = updated_count = skipped_count = 0
        self.stdout.write(self.style.MIGRATE_HEADING("Seeding Role Permissions..."))

        for role_name, modules in DEFAULTS.items():
            try:
                role, role_created = Role.objects.get_or_create(
                    name=role_name,
                    defaults={"description": f"Default {role_name.replace('_', ' ').title()} role"}
                )
                if role_created:
                    self.stdout.write(f"  Created role: {role_name}")
            except Exception as e:
                self.stdout.write(self.style.ERROR(f"  Error getting role {role_name}: {e}"))
                continue

            for module, actions in modules.items():
                existing = RolePermission.objects.filter(role=role, module=module).first()
                if existing and not force:
                    skipped_count += 1
                    continue
                perm_defaults = {
                    "can_view":   actions.get("view", False),
                    "can_create": actions.get("create", False),
                    "can_edit":   actions.get("edit", False),
                    "can_delete": actions.get("delete", False),
                }
                if existing:
                    for k, v in perm_defaults.items():
                        setattr(existing, k, v)
                    existing.save()
                    updated_count += 1
                else:
                    RolePermission.objects.create(role=role, module=module, **perm_defaults)
                    created_count += 1

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS(
            f"Done! Created: {created_count}, Updated: {updated_count}, Skipped: {skipped_count}"
        ))
        if skipped_count > 0:
            self.stdout.write(self.style.WARNING("  Tip: Use --force to overwrite existing permissions."))
