/**
 * PermissionGate — Renders children only if the user has the required permission.
 *
 * Usage:
 *   <PermissionGate module="patients" action="create">
 *     <AddPatientButton />
 *   </PermissionGate>
 *
 *   <PermissionGate module="billing" action="delete" fallback={<span>No access</span>}>
 *     <DeleteInvoiceButton />
 *   </PermissionGate>
 */
import { useHasPermission } from "../../modules/auth/hooks/usePermission"

export default function PermissionGate({ module, action = "view", children, fallback = null }) {
  const allowed = useHasPermission(module, action)
  return allowed ? children : fallback
}

/**
 * WithPermission HOC — wraps a component with a permission check.
 * Usage: const ProtectedButton = WithPermission(MyButton, "patients", "create")
 */
export function WithPermission(Component, module, action = "view") {
  return function PermissionWrapped(props) {
    const allowed = useHasPermission(module, action)
    if (!allowed) return null
    return <Component {...props} />
  }
}
