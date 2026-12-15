import { Navigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectIsAuthenticated, selectUserRole, selectUserPermissions } from '../../../modules/auth/store/authSlice'
import { useHasPermission, useIsAdmin } from '../../../modules/auth/hooks/usePermission'

export function PrivateRoute({ children }) {
  const reduxAuth = useSelector(selectIsAuthenticated)
  const hasLocalToken = !!localStorage.getItem('hms_access_token')
  const isAuthenticated = reduxAuth || hasLocalToken
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

export function RoleGuard({ children, allowedRoles }) {
  const role = useSelector(selectUserRole)

  const isAllowed = allowedRoles.includes(role) || role === 'SUPER_ADMIN' || role === 'ADMIN'

  if (!isAllowed) {
    return (
      <div className="page-container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔒</div>
        <h2 style={{ marginBottom: '0.5rem' }}>Access Denied</h2>
        <p className="text-muted">You don't have permission to view this page.</p>
        <p className="text-muted text-sm" style={{ marginTop: '0.5rem' }}>
          Your role: <strong style={{ color: 'var(--color-accent-primary)' }}>{role}</strong>
        </p>
      </div>
    )
  }

  return children
}

/**
 * PermissionGuard — Enforces module-level permission at the route level.
 * Use in addition to RoleGuard for granular access control.
 *
 * Usage:
 *   <PermissionGuard module="laboratory" action="view">
 *     <LabDashboard />
 *   </PermissionGuard>
 */
export function PermissionGuard({ children, module, action = 'view' }) {
  const isAdmin  = useIsAdmin()
  const allowed  = useHasPermission(module, action)

  if (!isAdmin && !allowed) {
    return (
      <div className="page-container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🚫</div>
        <h2 style={{ marginBottom: '0.5rem' }}>Permission Denied</h2>
        <p className="text-muted">
          Your role does not have <strong>{action}</strong> access to <strong>{module.replace('_', ' ')}</strong>.
        </p>
        <p className="text-muted text-sm" style={{ marginTop: '0.5rem' }}>
          Contact your administrator to request access.
        </p>
      </div>
    )
  }

  return children
}

export function PublicRoute({ children }) {
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const role = useSelector(selectUserRole)
  const user = useSelector(state => state.auth.user)

  const ROLE_ROUTES = {
    SUPER_ADMIN:   '/admin/dashboard',
    ADMIN:         '/admin/dashboard',
    DOCTOR:        '/doctor/dashboard',
    NURSE:         '/doctor/dashboard',
    RECEPTIONIST:  '/reception/dashboard',
    PHARMACIST:    '/pharmacy/dashboard',
    LAB_TECHNICIAN:'/lab/dashboard',
    HR_OFFICER:    '/admin/hr',
    ACCOUNTANT:    '/admin/billing',
    PATIENT:       '/patient/dashboard',
  }

  if (isAuthenticated) {
    // Custom role → use base_role for routing
    if (user?.custom_role_base) {
      const route = ROLE_ROUTES[user.custom_role_base] || '/admin/dashboard'
      return <Navigate to={route} replace />
    }
    const route = ROLE_ROUTES[role] || '/admin/dashboard'
    return <Navigate to={route} replace />
  }

  return children
}

