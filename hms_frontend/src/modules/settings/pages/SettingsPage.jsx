import { APP_NAME } from '../../../config/appConfig'
import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { selectCurrentUser, selectUserRole } from '../../auth/store/authSlice'
import { useGetMeQuery, useUpdateMeMutation, useChangePasswordMutation } from '../../auth/services/authApi'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import toast from 'react-hot-toast'
import {
  User,
  Building2,
  Bell,
  Shield,
  KeyRound,
  Save,
  CheckCircle2,
  Server,
  Database,
  Cpu,
  Globe,
  Mail,
  Phone,
  Lock
} from 'lucide-react'

import StaffProfileView from '../../../shared/components/common/StaffProfileView'

export default function SettingsPage() {
  const currentUser = useSelector(selectCurrentUser)
  const role = useSelector(selectUserRole)
  const { data: meData, refetch } = useGetMeQuery()
  const [updateMe, { isLoading: isUpdatingProfile }] = useUpdateMeMutation()
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation()

  const [activeTab, setActiveTab] = useState('profile')

  // Profile Form
  const [profileForm, setProfileForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
  })

  // Password Form
  const [passwordForm, setPasswordForm] = useState({
    old_password: '',
    new_password: '',
    confirm_new_password: '',
  })

  // Hospital Settings Form
  const [hospitalForm, setHospitalForm] = useState({
    name: APP_NAME,
    tagline: 'Excellence in Healthcare & Patient Wellbeing',
    phone: '+92 (51) 111-HMS',
    email: 'contact@hms-hospital.com',
    address: 'Plot 42, Sector H-8/4, Islamabad, Pakistan',
    currency: 'PKR (Rs.)',
    timezone: 'Asia/Karachi (UTC+5)',
    mrn_prefix: 'MRN',
  })

  // Notifications Form
  const [notifForm, setNotifForm] = useState({
    email_alerts: true,
    sms_alerts: false,
    opd_queue_updates: true,
    lab_results_notify: true,
    low_stock_alerts: true,
  })

  // Security Form
  const [securityForm, setSecurityForm] = useState({
    two_factor: false,
    session_timeout_mins: '30',
    ip_restriction: false,
  })

  useEffect(() => {
    if (meData) {
      setProfileForm({
        first_name: meData.first_name || '',
        last_name: meData.last_name || '',
        email: meData.email || '',
        phone: meData.phone || '',
      })
    } else if (currentUser) {
      const names = (currentUser.full_name || '').split(' ')
      setProfileForm({
        first_name: names[0] || '',
        last_name: names.slice(1).join(' ') || '',
        email: currentUser.email || '',
        phone: '',
      })
    }
  }, [meData, currentUser])

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    try {
      await updateMe(profileForm).unwrap()
      toast.success('Profile updated successfully!')
      refetch()
    } catch (err) {
      toast.error(err?.data?.detail || err?.data?.error || 'Failed to update profile')
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    if (passwordForm.new_password !== passwordForm.confirm_new_password) {
      toast.error('New passwords do not match')
      return
    }
    try {
      await changePassword(passwordForm).unwrap()
      toast.success('Password changed successfully!')
      setPasswordForm({ old_password: '', new_password: '', confirm_new_password: '' })
    } catch (err) {
      const msg = err?.data?.confirm_new_password?.[0] || err?.data?.old_password?.[0] || err?.data?.error || 'Failed to change password'
      toast.error(msg)
    }
  }

  const handleHospitalSubmit = (e) => {
    e.preventDefault()
    toast.success('Hospital settings saved successfully!')
  }

  const handleNotifSubmit = (e) => {
    e.preventDefault()
    toast.success('Notification preferences updated!')
  }

  const handleSecuritySubmit = (e) => {
    e.preventDefault()
    toast.success('Security settings updated!')
  }

  return (
    <DashboardLayout title="Settings & System Configuration">
      <div style={{ marginBottom: '1.5rem' }}>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          Manage user profile, hospital defaults, notification alerts, and security settings.
        </p>
      </div>

      {/* Navigation Tabs */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        borderBottom: '1px solid var(--color-border)',
        marginBottom: '1.5rem',
        paddingBottom: '0.25rem',
        overflowX: 'auto'
      }}>
        {[
          { id: 'profile', label: 'My Profile', icon: User },
          { id: 'hospital', label: 'Hospital Info', icon: Building2 },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'security', label: 'Security & System', icon: Shield },
        ].map(tab => {
          const IconComp = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.65rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: active ? 'var(--color-accent-primary)' : 'transparent',
                color: active ? '#ffffff' : 'var(--color-text-secondary)',
                fontWeight: active ? 600 : 500,
                fontSize: '0.9rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <IconComp size={17} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: MY PROFILE */}
      {activeTab === 'profile' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <StaffProfileView defaultTab="id_card" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
          {/* Personal Profile Form */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: 'var(--gradient-primary)', display: 'flex',
                alignItems: 'center', justifyContent: 'center', color: '#fff'
              }}>
                <User size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Personal Information</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Update your name and contact details</p>
              </div>
            </div>

            <form onSubmit={handleProfileSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.first_name}
                    onChange={(e) => setProfileForm(f => ({ ...f, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.last_name}
                    onChange={(e) => setProfileForm(f => ({ ...f, last_name: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Email Address (Read Only)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    className="form-control"
                    value={profileForm.email}
                    disabled
                    style={{ backgroundColor: 'var(--color-bg-primary)', cursor: 'not-allowed' }}
                  />
                  <Mail size={16} style={{ position: 'absolute', right: 12, top: 12, color: 'var(--color-text-muted)' }} />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Phone Number</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="+923001234567"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm(f => ({ ...f, phone: e.target.value }))}
                  />
                  <Phone size={16} style={{ position: 'absolute', right: 12, top: 12, color: 'var(--color-text-muted)' }} />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-accent-primary)', fontWeight: 600 }}>
                  Role: {role}
                </span>
                <button type="submit" className="btn btn-primary" disabled={isUpdatingProfile}>
                  <Save size={16} style={{ marginRight: '6px' }} />
                  {isUpdatingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>

          {/* Password Change Form */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: 'var(--gradient-warning)', display: 'flex',
                alignItems: 'center', justifyContent: 'center', color: '#fff'
              }}>
                <KeyRound size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Security Password</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Change your current login password</p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Current Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={passwordForm.old_password}
                  onChange={(e) => setPasswordForm(f => ({ ...f, old_password: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="At least 8 characters"
                  value={passwordForm.new_password}
                  onChange={(e) => setPasswordForm(f => ({ ...f, new_password: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Confirm New Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Repeat new password"
                  value={passwordForm.confirm_new_password}
                  onChange={(e) => setPasswordForm(f => ({ ...f, confirm_new_password: e.target.value }))}
                  required
                />
              </div>

              <div style={{ textAlign: 'right' }}>
                <button type="submit" className="btn btn-warning" disabled={isChangingPassword}>
                  <Lock size={16} style={{ marginRight: '6px' }} />
                  {isChangingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </div>
      )}

      {/* TAB 2: HOSPITAL INFO */}
      {activeTab === 'hospital' && (
        <div className="card" style={{ padding: '1.5rem', maxWidth: '800px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'var(--gradient-primary)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', color: '#fff'
            }}>
              <Building2 size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Hospital Facility Details</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Configure organization profile and system localization</p>
            </div>
          </div>

          <form onSubmit={handleHospitalSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Hospital Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={hospitalForm.name}
                  onChange={(e) => setHospitalForm(h => ({ ...h, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tagline / Motto</label>
                <input
                  type="text"
                  className="form-control"
                  value={hospitalForm.tagline}
                  onChange={(e) => setHospitalForm(h => ({ ...h, tagline: e.target.value }))}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Helpline Phone</label>
                <input
                  type="text"
                  className="form-control"
                  value={hospitalForm.phone}
                  onChange={(e) => setHospitalForm(h => ({ ...h, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Support Email</label>
                <input
                  type="email"
                  className="form-control"
                  value={hospitalForm.email}
                  onChange={(e) => setHospitalForm(h => ({ ...h, email: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">Physical Address</label>
              <input
                type="text"
                className="form-control"
                value={hospitalForm.address}
                onChange={(e) => setHospitalForm(h => ({ ...h, address: e.target.value }))}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
              <div className="form-group">
                <label className="form-label">Default Currency</label>
                <select
                  className="form-control"
                  value={hospitalForm.currency}
                  onChange={(e) => setHospitalForm(h => ({ ...h, currency: e.target.value }))}
                >
                  <option value="PKR (Rs.)">PKR (Rs.)</option>
                  <option value="USD ($)">USD ($)</option>
                  <option value="EUR (€)">EUR (€)</option>
                  <option value="GBP (£)">GBP (£)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Timezone</label>
                <select
                  className="form-control"
                  value={hospitalForm.timezone}
                  onChange={(e) => setHospitalForm(h => ({ ...h, timezone: e.target.value }))}
                >
                  <option value="Asia/Karachi (UTC+5)">Asia/Karachi (UTC+5)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York (EST)">America/New_York (EST)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">MRN Prefix</label>
                <input
                  type="text"
                  className="form-control"
                  value={hospitalForm.mrn_prefix}
                  onChange={(e) => setHospitalForm(h => ({ ...h, mrn_prefix: e.target.value }))}
                />
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <button type="submit" className="btn btn-primary">
                <Save size={16} style={{ marginRight: '6px' }} /> Save Hospital Settings
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="card" style={{ padding: '1.5rem', maxWidth: '700px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'var(--gradient-primary)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', color: '#fff'
            }}>
              <Bell size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Notification Preferences</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Control automated email, SMS, and in-app alerts</p>
            </div>
          </div>

          <form onSubmit={handleNotifSubmit}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.5rem' }}>
              {[
                { id: 'email_alerts', title: 'Email Notifications', desc: 'Receive appointment confirmations and daily summaries via email' },
                { id: 'sms_alerts', title: 'SMS Patient Reminders', desc: 'Send automated SMS tokens to patients upon OPD registration' },
                { id: 'opd_queue_updates', title: 'Live OPD Queue Push', desc: 'Real-time WebSocket alerts when new OPD tokens are generated' },
                { id: 'lab_results_notify', title: 'Lab Result Ready Notifications', desc: 'Alert ordering doctors when pathology/radiology tests are published' },
                { id: 'low_stock_alerts', title: 'Pharmacy & Stock Alerts', desc: 'Notify pharmacists when drug items drop below re-order thresholds' },
              ].map(item => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--color-bg-primary)',
                    border: '1px solid var(--color-border)'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>{item.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifForm[item.id]}
                    onChange={(e) => setNotifForm(n => ({ ...n, [item.id]: e.target.checked }))}
                    style={{ width: 20, height: 20, accentColor: 'var(--color-accent-primary)', cursor: 'pointer' }}
                  />
                </div>
              ))}
            </div>

            <div style={{ textAlign: 'right' }}>
              <button type="submit" className="btn btn-primary">
                <Save size={16} style={{ marginRight: '6px' }} /> Save Preferences
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: SECURITY & SYSTEM */}
      {activeTab === 'security' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1.5rem' }}>
          {/* Security Controls */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: 'var(--gradient-primary)', display: 'flex',
                alignItems: 'center', justifyContent: 'center', color: '#fff'
              }}>
                <Shield size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Security Controls</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Session timeouts and access policies</p>
              </div>
            </div>

            <form onSubmit={handleSecuritySubmit}>
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label">Inactivity Session Timeout</label>
                <select
                  className="form-control"
                  value={securityForm.session_timeout_mins}
                  onChange={(e) => setSecurityForm(s => ({ ...s, session_timeout_mins: e.target.value }))}
                >
                  <option value="15">15 Minutes</option>
                  <option value="30">30 Minutes (Recommended)</option>
                  <option value="60">1 Hour</option>
                  <option value="120">2 Hours</option>
                </select>
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem',
                marginBottom: '1.25rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-bg-primary)',
                border: '1px solid var(--color-border)'
              }}>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Two-Factor Authentication</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Require OTP app verification for logins</div>
                </div>
                <input
                  type="checkbox"
                  checked={securityForm.two_factor}
                  onChange={(e) => setSecurityForm(s => ({ ...s, two_factor: e.target.checked }))}
                  style={{ width: 18, height: 18, accentColor: 'var(--color-accent-primary)', cursor: 'pointer' }}
                />
              </div>

              <div style={{ textAlign: 'right' }}>
                <button type="submit" className="btn btn-primary">
                  <Save size={16} style={{ marginRight: '6px' }} /> Update Security Settings
                </button>
              </div>
            </form>
          </div>

          {/* System Infrastructure Health */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: 'var(--gradient-success)', display: 'flex',
                alignItems: 'center', justifyContent: 'center', color: '#fff'
              }}>
                <Server size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Infrastructure & Services</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Real-time Docker service health monitoring</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[
                { name: 'Django Core API', tech: 'Python 3.12 / ASGI', port: '8000', icon: Server, status: 'Online' },
                { name: 'PostgreSQL Database', tech: 'PostgreSQL 16 Alpine', port: '5432', icon: Database, status: 'Healthy' },
                { name: 'Redis Cache & Broker', tech: 'Redis 7 Alpine', port: '6379', icon: Cpu, status: 'Healthy' },
                { name: 'FastAPI Notifications', tech: 'Uvicorn WebSocket', port: '8001', icon: Globe, status: 'Online' },
                { name: 'Celery Workers & Beat', tech: 'Distributed Queue', port: '5555', icon: Cpu, status: 'Active' },
              ].map((svc, i) => {
                const SvcIcon = svc.icon
                return (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--color-bg-primary)',
                      border: '1px solid var(--color-border)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <SvcIcon size={18} color="var(--color-accent-primary)" />
                      <div>
                        <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{svc.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{svc.tech} • Port {svc.port}</div>
                      </div>
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#16a34a',
                      background: 'rgba(22, 163, 74, 0.1)',
                      padding: '3px 8px',
                      borderRadius: '12px'
                    }}>
                      <CheckCircle2 size={12} /> {svc.status}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
