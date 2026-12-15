/**
 * usePermission — Hook for granular module-level permission checks.
 *
 * Usage:
 *   const { canView, canCreate, canEdit, canDelete, hasAny } = usePermission('patients')
 *
 * Admin / SuperAdmin always get all = true.
 * Falls back to false if permissions are not yet loaded.
 */
import { useSelector } from "react-redux"
import { selectUserRole, selectUserPermissions } from "../store/authSlice"

const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN"]

export function usePermission(module) {
  const role        = useSelector(selectUserRole)
  const permissions = useSelector(selectUserPermissions)

  // Admins always have full access — short circuit
  if (ADMIN_ROLES.includes(role)) {
    return { canView: true, canCreate: true, canEdit: true, canDelete: true, hasAny: true }
  }

  const modulePerm = permissions?.[module]

  if (!modulePerm) {
    return { canView: false, canCreate: false, canEdit: false, canDelete: false, hasAny: false }
  }

  const canView   = Boolean(modulePerm.can_view)
  const canCreate = Boolean(modulePerm.can_create)
  const canEdit   = Boolean(modulePerm.can_edit)
  const canDelete = Boolean(modulePerm.can_delete)
  const hasAny    = canView || canCreate || canEdit || canDelete

  return { canView, canCreate, canEdit, canDelete, hasAny }
}

/**
 * useIsAdmin — returns true if current user is Admin or SuperAdmin.
 */
export function useIsAdmin() {
  const role = useSelector(selectUserRole)
  return ADMIN_ROLES.includes(role)
}

/**
 * useHasPermission — single-action check.
 * Example: const allowed = useHasPermission("laboratory", "create")
 */
export function useHasPermission(module, action) {
  const { canView, canCreate, canEdit, canDelete } = usePermission(module)
  const map = { view: canView, create: canCreate, edit: canEdit, delete: canDelete }
  return map[action] ?? false
}
