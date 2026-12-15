import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { selectCurrentUser, selectUserRole, logout } from '../../../modules/auth/store/authSlice'
import { usePermission, useIsAdmin } from '../../../modules/auth/hooks/usePermission'
import StaffIdCardModal from '../common/StaffIdCardModal'
import { APP_NAME } from '../../../config/appConfig'
import toast from 'react-hot-toast'
import {
  LayoutDashboard, Users, Calendar, Ticket, Stethoscope, Pill,
  FlaskConical, CreditCard, Building2, Package, UserCheck, BarChart3,
  Settings, ClipboardList, FileSpreadsheet, PlusCircle, AlertTriangle,
  LogOut, Hospital, ShieldCheck, BedDouble, Ambulance, Syringe,
  Scan, Droplets, Activity, HeartPulse, Truck, Wrench, Share2, MessageSquare, IdCard
} from 'lucide-react'

// Module → sidebar nav item definition
// The "module" key matches the MODULE_KEYS used in RolePermission
const ALL_NAV = {
  ADMIN: [
    { label: 'Overview',        section: 'Core',       icon: LayoutDashboard, to: '/admin/dashboard',    module: null },
    { label: 'Patients',        section: 'Clinical',   icon: Users,           to: '/admin/patients',     module: 'patients' },
    { label: 'Appointments',    section: 'Clinical',   icon: Calendar,        to: '/admin/appointments', module: 'appointments' },
    { label: 'OPD Queue',       section: 'Clinical',   icon: Ticket,          to: '/admin/opd',          module: 'appointments' },
    { label: 'Staff',           section: 'Operations', icon: Stethoscope,     to: '/admin/staff',        module: 'doctors' },
    { label: 'Pharmacy',        section: 'Clinical',   icon: Pill,            to: '/admin/pharmacy',     module: 'pharmacy' },
    { label: 'Laboratory',      section: 'Clinical',   icon: FlaskConical,    to: '/admin/lab',          module: 'laboratory' },
    { label: 'Billing',         section: 'Finance',    icon: CreditCard,      to: '/admin/billing',      module: 'billing' },
    { label: 'Inpatient (IPD)', section: 'Clinical',   icon: BedDouble,       to: '/admin/inpatient',    module: 'ipd' },
    { label: 'Emergency',       section: 'Clinical',   icon: Ambulance,       to: '/admin/emergency',    module: 'emergency' },
    { label: 'Operation Theatre',section:'Clinical',   icon: Syringe,         to: '/admin/ot',           module: 'ot' },
    { label: 'Radiology',       section: 'Clinical',   icon: Scan,            to: '/admin/radiology',    module: 'radiology' },
    { label: 'Blood Bank',      section: 'Clinical',   icon: Droplets,        to: '/admin/blood-bank',   module: 'blood_bank' },
    { label: 'Insurance & Claims', section: 'Finance', icon: ShieldCheck,     to: '/admin/insurance',    module: 'billing' },
    { label: 'Maternity / Labor', section: 'Clinical',  icon: HeartPulse,      to: '/admin/maternity',    module: 'patients' },
    { label: 'Duty Schedule',   section: 'Schedule',   icon: Calendar,        to: '/admin/schedule',     module: 'doctors' },
    { label: 'Staff Attendance', section: 'Schedule',   icon: UserCheck,       to: '/admin/attendance',   module: 'doctors' },
    { label: 'Ambulance',       section: 'Operations', icon: Ambulance,       to: '/admin/ambulance',    module: 'emergency' },
    { label: 'Feedback System', section: 'System',     icon: MessageSquare,   to: '/admin/feedback',     module: null },
    { label: 'Vendor / PO',     section: 'Operations', icon: Truck,           to: '/admin/vendors',      module: 'inventory' },
    { label: 'Equipment / Assets', section: 'Operations', icon: Wrench,       to: '/admin/equipment',    module: 'inventory' },
    { label: 'CSSD Sterilization', section: 'Operations', icon: Activity,     to: '/admin/cssd',         module: 'ot' },
    { label: 'Referrals',       section: 'Clinical',   icon: Share2,          to: '/admin/referrals',    module: 'patients' },
    { label: 'Inventory',       section: 'Operations', icon: Package,         to: '/admin/inventory',    module: null },
    { label: 'HR & Payroll',    section: 'Operations', icon: UserCheck,       to: '/admin/hr',           module: 'hr_payroll' },
    { label: 'EMR / Records',   section: 'Clinical',   icon: ClipboardList,   to: '/admin/emr',          module: 'patients' },
    { label: 'Prescriptions',   section: 'Clinical',   icon: Pill,            to: '/admin/prescriptions', module: 'pharmacy' },
    { label: 'Analytics',       section: 'Insights',   icon: BarChart3,       to: '/admin/analytics',    module: 'reports' },
    { label: 'Roles & Permissions', section: 'System', icon: ShieldCheck,     to: '/admin/roles',        module: 'user_management' },
    { label: 'User Management', section: 'System',     icon: UserCheck,       to: '/admin/users',        superAdminOnly: true },
    { label: 'Report Builder',  section: 'System',     icon: FileSpreadsheet, to: '/admin/report-builder', superAdminOnly: true },
    { label: 'Settings',        section: 'System',     icon: Settings,        to: '/admin/settings',     module: null },
  ],
  DOCTOR: [
    { label: 'Dashboard',       section: 'Core',       icon: LayoutDashboard, to: '/doctor/dashboard',   module: null },
    { label: 'My Patients',     section: 'Clinical',   icon: Users,           to: '/doctor/patients',    module: 'patients' },
    { label: 'Appointments',    section: 'Clinical',   icon: Calendar,        to: '/doctor/appointments', module: 'appointments' },
    { label: 'EMR / Records',   section: 'Clinical',   icon: ClipboardList,   to: '/doctor/emr',         module: 'patients' },
    { label: 'Prescriptions',   section: 'Clinical',   icon: Pill,            to: '/doctor/prescriptions', module: 'pharmacy' },
    { label: 'Lab Requests',    section: 'Clinical',   icon: FlaskConical,    to: '/doctor/lab',         module: 'laboratory' },
    { label: 'OT Schedule',     section: 'Schedule',   icon: Syringe,         to: '/doctor/ot',          module: 'ot' },
    { label: 'Duty Schedule',   section: 'Schedule',   icon: Calendar,        to: '/doctor/schedule',    module: null },
    { label: 'Settings',        section: 'System',     icon: Settings,        to: '/doctor/settings',    module: null },
  ],
  RECEPTIONIST: [
    { label: 'Dashboard',       section: 'Core',       icon: LayoutDashboard, to: '/reception/dashboard', module: null },
    { label: 'Register Patient',section: 'Patients',   icon: PlusCircle,      to: '/reception/patients/register', module: 'patients' },
    { label: 'Patients',        section: 'Patients',   icon: Users,           to: '/reception/patients', module: 'patients' },
    { label: 'Appointments',    section: 'Appointments',icon: Calendar,       to: '/reception/appointments', module: 'appointments' },
    { label: 'OPD Queue',       section: 'Appointments',icon: Ticket,         to: '/reception/opd',      module: 'appointments' },
    { label: 'Billing',         section: 'Finance',    icon: CreditCard,      to: '/reception/billing',  module: 'billing' },
    { label: 'Settings',        section: 'System',     icon: Settings,        to: '/reception/settings', module: null },
  ],
  PHARMACIST: [
    { label: 'Dashboard',       section: 'Core',       icon: LayoutDashboard, to: '/pharmacy/dashboard', module: null },
    { label: 'Prescriptions',   section: 'Dispensing', icon: ClipboardList,   to: '/pharmacy/prescriptions', module: 'pharmacy' },
    { label: 'Drug Catalogue',  section: 'Inventory',  icon: Pill,            to: '/pharmacy/drugs',     module: 'pharmacy' },
    { label: 'Drug Batches',    section: 'Inventory',  icon: Package,         to: '/pharmacy/batches',   module: 'pharmacy' },
    { label: 'Low Stock',       section: 'Alerts',     icon: AlertTriangle,   to: '/pharmacy/alerts',    module: 'pharmacy' },
    { label: 'Settings',        section: 'System',     icon: Settings,        to: '/pharmacy/settings',  module: null },
  ],
  LAB_TECHNICIAN: [
    { label: 'Dashboard',       section: 'Core',       icon: LayoutDashboard, to: '/lab/dashboard',      module: null },
    { label: 'Test Requests',   section: 'Lab',        icon: FlaskConical,    to: '/lab/requests',       module: 'laboratory' },
    { label: 'Sample Collection',section:'Lab',        icon: Stethoscope,     to: '/lab/samples',        module: 'laboratory' },
    { label: 'Reports',         section: 'Lab',        icon: FileSpreadsheet, to: '/lab/reports',        module: 'laboratory' },
    { label: 'Test Catalogue',  section: 'Setup',      icon: ClipboardList,   to: '/lab/catalogue',      module: 'laboratory' },
    { label: 'Settings',        section: 'System',     icon: Settings,        to: '/lab/settings',       module: null },
  ],
  PATIENT: [
    { label: 'My Dashboard',    section: 'Core',       icon: LayoutDashboard, to: '/patient/dashboard',  module: null },
    { label: 'My Records',      section: 'Health',     icon: ClipboardList,   to: '/patient/records',    module: 'patients' },
    { label: 'Appointments',    section: 'Health',     icon: Calendar,        to: '/patient/appointments', module: 'appointments' },
    { label: 'Lab Reports',     section: 'Health',     icon: FlaskConical,    to: '/patient/lab-reports', module: 'laboratory' },
    { label: 'Settings',        section: 'System',     icon: Settings,        to: '/patient/settings',   module: null },
  ],
  NURSE: [
    { label: 'Dashboard',       section: 'Core',       icon: LayoutDashboard, to: '/doctor/dashboard',   module: null },
    { label: 'Ward Patients',   section: 'Clinical',   icon: Users,           to: '/doctor/patients',    module: 'patients' },
    { label: 'Appointments',    section: 'Clinical',   icon: Calendar,        to: '/doctor/appointments', module: 'appointments' },
    { label: 'EMR Notes',       section: 'Clinical',   icon: ClipboardList,   to: '/doctor/emr',         module: 'patients' },
    { label: 'Settings',        section: 'System',     icon: Settings,        to: '/doctor/settings',    module: null },
  ],
  HR_OFFICER: [
    { label: 'HR Dashboard',    section: 'Core',       icon: LayoutDashboard, to: '/admin/hr',           module: null },
    { label: 'Staff Directory', section: 'Operations', icon: Stethoscope,     to: '/admin/staff',        module: 'doctors' },
    { label: 'Duty Schedule',   section: 'Operations', icon: Calendar,        to: '/admin/schedule',     module: null },
    { label: 'Settings',        section: 'System',     icon: Settings,        to: '/admin/settings',     module: null },
  ],
  ACCOUNTANT: [
    { label: 'Billing Dashboard',section:'Core',       icon: LayoutDashboard, to: '/admin/billing',      module: null },
    { label: 'Invoices',        section: 'Finance',    icon: CreditCard,      to: '/admin/billing',      module: 'billing' },
    { label: 'Reports',         section: 'Reports',    icon: BarChart3,       to: '/admin/analytics',    module: 'reports' },
    { label: 'Settings',        section: 'System',     icon: Settings,        to: '/admin/settings',     module: null },
  ],
}
// SUPER_ADMIN sees the same as ADMIN
ALL_NAV.SUPER_ADMIN = ALL_NAV.ADMIN

/**
 * FilteredNav — wraps individual nav items to check permissions.
 * Items without a module key are always shown (e.g. Dashboard, Settings).
 */
function NavItem({ item }) {
  const perm = usePermission(item.module)
  const isAdmin = useIsAdmin()
  const role = useSelector(selectUserRole)

  if (item.superAdminOnly && role !== 'SUPER_ADMIN') {
    return null
  }

  // Items with no module key → always show
  if (!item.module) {
    return <NavItemLink item={item} />
  }
  // Admin → always show
  if (isAdmin) {
    return <NavItemLink item={item} />
  }
  // Non-admin → only show if user has view permission for the module
  if (!perm.canView) return null
  return <NavItemLink item={item} />
}

function NavItemLink({ item }) {
  const IconComponent = item.icon
  return (
    <NavLink
      to={item.to}
      className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
    >
      <span className="nav-item-icon">
        {IconComponent && <IconComponent size={20} strokeWidth={1.75} />}
      </span>
      <span>{item.label}</span>
    </NavLink>
  )
}

export default function Sidebar() {
  const user    = useSelector(selectCurrentUser)
  const role    = useSelector(selectUserRole)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [showIdCard, setShowIdCard] = useState(false)

  const navItems = ALL_NAV[role] || ALL_NAV.ADMIN
  const sections = [...new Set(navItems.map(item => item.section))]

  const handleLogout = () => {
    dispatch(logout())
    toast.success('Logged out successfully')
    navigate('/login')
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Hospital size={20} color="#ffffff" />
        </div>
        <div className="sidebar-logo-text">
          <div className="sidebar-logo-title">{APP_NAME}</div>
          <div className="sidebar-logo-subtitle">SYSTEM</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {sections.map(section => {
          const sectionItems = navItems.filter(item => item.section === section)
          return (
            <div key={section}>
              <div className="nav-section-label">{section}</div>
              {sectionItems.map(item => (
                <NavItem key={item.to} item={item} />
              ))}
            </div>
          )
        })}
      </nav>

      <div style={{
        padding: '1rem',
        borderTop: '1px solid rgba(255, 255, 255, 0.15)',
        background: 'rgba(0, 0, 0, 0.12)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
      }}>
        <div style={{
          width: 36, height: 36,
          background: 'rgba(255, 255, 255, 0.2)',
          border: '1px solid rgba(255, 255, 255, 0.35)',
          borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '0.875rem', fontWeight: 700, color: '#ffffff',
          flexShrink: 0,
        }}>
          {user?.full_name?.charAt(0) || 'U'}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: '#ffffff' }}>
            {user?.full_name}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#93c5fd', fontWeight: 600, textTransform: 'capitalize' }}>
            {user?.custom_role || role?.replace('_', ' ')}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
          <button
            onClick={() => setShowIdCard(true)}
            title="My Staff ID Card & QR Token"
            style={{
              padding: '6px',
              background: 'rgba(56, 189, 248, 0.2)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: '8px',
              color: '#38bdf8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.4)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.2)'}
          >
            <IdCard size={16} color="#38bdf8" />
          </button>
          <button
            onClick={handleLogout}
            title="Logout"
            style={{
              padding: '6px',
              background: 'rgba(255, 255, 255, 0.15)',
              border: 'none',
              borderRadius: '8px',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.8)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'}
          >
            <LogOut size={16} color="#ffffff" />
          </button>
        </div>
      </div>

      <StaffIdCardModal
        isOpen={showIdCard}
        onClose={() => setShowIdCard(false)}
        staffData={user}
      />
    </aside>
  )
}
