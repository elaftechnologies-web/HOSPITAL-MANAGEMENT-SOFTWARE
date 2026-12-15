import React, { useState, useEffect, useCallback } from 'react'
import { useSelector } from 'react-redux'
import { selectAccessToken, selectUserRole } from '../store/authSlice'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import SearchBar from '../../../shared/components/common/SearchBar'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'
import {
  Users, UserPlus, ShieldCheck, Edit, Trash2, Power, KeyRound,
  Copy, Check, Search, Filter, ShieldAlert, History, UserCheck,
  Building2, Stethoscope, AlertCircle, X, CheckCircle2, Lock
} from 'lucide-react'

const SYSTEM_ROLES = [
  { id: 'SUPER_ADMIN', name: 'Super Admin' },
  { id: 'ADMIN', name: 'Admin' },
  { id: 'DOCTOR', name: 'Doctor' },
  { id: 'NURSE', name: 'Senior Nurse' },
  { id: 'RECEPTIONIST', name: 'Receptionist' },
  { id: 'PHARMACIST', name: 'Pharmacist' },
  { id: 'LAB_TECHNICIAN', name: 'Lab Technician' },
  { id: 'RADIOLOGIST', name: 'Radiologist' },
  { id: 'BLOOD_BANK_STAFF', name: 'Blood Bank Staff' },
  { id: 'OT_COORDINATOR', name: 'OT Coordinator' },
  { id: 'EMERGENCY_STAFF', name: 'Emergency Staff' },
  { id: 'HR_OFFICER', name: 'HR Officer' },
  { id: 'ACCOUNTANT', name: 'Accountant' },
]

export default function UserManagementPage() {
  const token = useSelector(selectAccessToken)
  const currentRole = useSelector(selectUserRole)

  const [activeTab, setActiveTab] = useState('users') // 'users' | 'audit'
  const [users, setUsers] = useState([])
  const [departments, setDepartments] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [loading, setLoading] = useState(false)

  // Filters state
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [createdCredentialsModal, setCreatedCredentialsModal] = useState(null) // { email, temp_password, full_name, role }
  const [resetPasswordModal, setResetPasswordModal] = useState(null) // { full_name, temp_password }
  const [copied, setCopied] = useState(false)

  // Fetch Users List
  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const query = new URLSearchParams({
        search: search || '',
        role: roleFilter || '',
        department: deptFilter || '',
        status: statusFilter || ''
      }).toString()

      const res = await authFetch(`/api/v1/auth/manage-users/?${query}`)
      if (res.ok) {
        const data = await res.json()
        setUsers(data.results || [])
      } else {
        const errData = await res.json().catch(() => ({}))
        if (res.status === 401) {
          toast.error('Session expired. Please log out and log in again.')
        } else {
          const msg = typeof errData?.error === 'string'
            ? errData.error
            : (errData?.error?.message || errData?.detail || 'Failed to load user directory')
          toast.error(msg)
        }
      }
    } catch {
      toast.error('Network error loading users')
    } finally {
      setLoading(false)
    }
  }, [search, roleFilter, deptFilter, statusFilter])

  // Fetch Departments
  const fetchDepartments = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/staff/departments/')
      if (res.ok) {
        const data = await res.json()
        setDepartments(Array.isArray(data) ? data : data.results || [])
      }
    } catch {
      // silent fail
    }
  }, [])

  // Fetch Audit Logs
  const fetchAuditLogs = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/auth/user-audit-logs/')
      if (res.ok) {
        const data = await res.json()
        setAuditLogs(Array.isArray(data) ? data : data.results || [])
      }
    } catch {
      // silent fail
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers()
    } else if (activeTab === 'audit') {
      fetchAuditLogs()
    }
  }, [activeTab, fetchUsers, fetchAuditLogs])

  useEffect(() => {
    fetchDepartments()
  }, [fetchDepartments])

  // Admin Enforcement check
  if (currentRole !== 'SUPER_ADMIN' && currentRole !== 'ADMIN') {
    return (
      <DashboardLayout title="Access Restricted">
        <div style={{ padding: '4rem 1rem', textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
          <ShieldAlert size={64} color="#ef4444" style={{ marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>Admin Restricted Area</h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.5 }}>
            Only <strong>Super Admin</strong> and <strong>Admin</strong> accounts have authorization to access the User Creation & System Account Management panel.
          </p>
        </div>
      </DashboardLayout>
    )
  }

  // Create User Handler
  const handleCreateUser = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      email: fd.get('email'),
      first_name: fd.get('first_name'),
      last_name: fd.get('last_name'),
      phone: fd.get('phone'),
      role: fd.get('role'),
      department_id: fd.get('department_id') || null,
      password: fd.get('password') || ''
    }

    try {
      const res = await authFetch('/api/v1/auth/manage-users/', {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (res.ok) {
        toast.success(`User ${payload.first_name} created successfully!`)
        setShowCreateModal(false)
        setCreatedCredentialsModal({
          full_name: `${payload.first_name} ${payload.last_name}`,
          email: payload.email,
          temp_password: data.temp_password,
          role: payload.role
        })
        fetchUsers()
      } else {
        toast.error(data.error || 'Failed to create user')
      }
    } catch {
      toast.error('Network error creating user')
    }
  }

  // Edit User Handler
  const handleEditUser = async (e) => {
    e.preventDefault()
    if (!editingUser) return

    const fd = new FormData(e.target)
    const payload = {
      first_name: fd.get('first_name'),
      last_name: fd.get('last_name'),
      phone: fd.get('phone'),
      role: fd.get('role'),
      department_id: fd.get('department_id') || null
    }

    try {
      const res = await authFetch(`/api/v1/auth/manage-users/${editingUser.id}/`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        toast.success(`Updated ${payload.first_name}'s profile`)
        setEditingUser(null)
        fetchUsers()
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to update user')
      }
    } catch {
      toast.error('Network error updating user')
    }
  }

  // Toggle Activate / Deactivate
  const handleToggleActive = async (userObj) => {
    const actionText = userObj.is_active ? 'deactivate' : 'activate'
    if (!confirm(`Are you sure you want to ${actionText} ${userObj.full_name}'s account?`)) return

    try {
      const res = await authFetch(`/api/v1/auth/manage-users/${userObj.id}/toggle-active/`, {
        method: 'POST'
      })

      const data = await res.json()
      if (res.ok) {
        toast.success(data.message)
        fetchUsers()
      } else {
        toast.error(data.error || 'Failed to update user status')
      }
    } catch {
      toast.error('Network error')
    }
  }

  // Admin Reset Password
  const handleResetPassword = async (userObj) => {
    if (!confirm(`Generate a new temporary password for ${userObj.full_name}?`)) return

    try {
      const res = await authFetch(`/api/v1/auth/manage-users/${userObj.id}/reset-password/`, {
        method: 'POST'
      })

      const data = await res.json()
      if (res.ok) {
        setResetPasswordModal({
          full_name: userObj.full_name,
          temp_password: data.temp_password
        })
      } else {
        toast.error(data.error || 'Failed to reset password')
      }
    } catch {
      toast.error('Network error resetting password')
    }
  }

  // Delete User
  const handleDeleteUser = async (userObj) => {
    if (!confirm(`PERMANENT DELETE: Are you sure you want to delete ${userObj.full_name} (${userObj.email})?`)) return

    try {
      const res = await authFetch(`/api/v1/auth/manage-users/${userObj.id}/`, {
        method: 'DELETE'
      })

      if (res.ok) {
        toast.success(`User ${userObj.full_name} deleted`)
        fetchUsers()
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to delete user')
      }
    } catch {
      toast.error('Network error deleting user')
    }
  }

  // Copy helper
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    toast.success('Credentials copied to clipboard!')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <DashboardLayout title="User Account Management (Super Admin)">
      <div style={{ maxWidth: '100%', margin: '0 auto' }}>
        {/* Banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
            color: '#ffffff',
            borderRadius: '16px',
            padding: '1.5rem 1.75rem',
            marginBottom: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            boxShadow: '0 10px 30px rgba(15, 23, 42, 0.25)'
          }}
        >
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#60a5fa', marginBottom: '0.3rem' }}>
              🛡️ Super Admin Controls • System Access Directory
            </div>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0 0 0.3rem' }}>
              Staff User Account Management
            </h1>
            <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
              Create new staff login credentials, assign system roles, manage active status, and audit security events.
            </p>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '0.7rem 1.4rem',
              fontWeight: 800,
              fontSize: '0.92rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)'
            }}
          >
            <UserPlus size={18} /> Create New Staff User
          </button>
        </div>

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Staff Users</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{users.length}</div>
          </div>
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Active Accounts</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#16a34a', marginTop: '2px' }}>
              {users.filter(u => u.is_active).length}
            </div>
          </div>
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#ef4444', textTransform: 'uppercase' }}>Deactivated Accounts</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ef4444', marginTop: '2px' }}>
              {users.filter(u => !u.is_active).length}
            </div>
          </div>
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563eb', textTransform: 'uppercase' }}>System Roles</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#2563eb', marginTop: '2px' }}>{SYSTEM_ROLES.length}</div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>
          <button
            onClick={() => setActiveTab('users')}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none',
              background: activeTab === 'users' ? '#1e293b' : 'transparent',
              color: activeTab === 'users' ? '#ffffff' : '#64748b',
              fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '6px'
            }}
          >
            <Users size={16} /> All Staff Users ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none',
              background: activeTab === 'audit' ? '#1e293b' : 'transparent',
              color: activeTab === 'audit' ? '#ffffff' : '#64748b',
              fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '6px'
            }}
          >
            <History size={16} /> User Activity Audit Logs
          </button>
        </div>

        {/* TAB 1: USERS DIRECTORY */}
        {activeTab === 'users' && (
          <div>
            {/* Search & Filter Controls */}
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', marginBottom: '1.25rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 260 }}>
                <SearchBar
                  placeholder="Search by name, email, or phone number..."
                  value={search}
                  onChange={setSearch}
                  loading={loading}
                />
              </div>

              <select
                className="form-control"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                style={{ width: 170 }}
              >
                <option value="">All Roles</option>
                {SYSTEM_ROLES.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>

              <select
                className="form-control"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                style={{ width: 180 }}
              >
                <option value="">All Departments</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>

              <select
                className="form-control"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ width: 140 }}
              >
                <option value="">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>

            {/* Users Table */}
            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
              {users.length === 0 ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                  <UserCheck size={48} style={{ opacity: 0.3, marginBottom: '0.75rem' }} />
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#334155' }}>No staff user accounts found</div>
                  <p style={{ fontSize: '0.85rem' }}>Create a new staff user or adjust your search filters.</p>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      <th style={{ padding: '12px 16px' }}>User / Email</th>
                      <th style={{ padding: '12px 16px' }}>Assigned Role</th>
                      <th style={{ padding: '12px 16px' }}>Department</th>
                      <th style={{ padding: '12px 16px' }}>Status</th>
                      <th style={{ padding: '12px 16px' }}>Created Date</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ fontWeight: 800, color: '#0f172a' }}>{u.full_name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{u.email} • {u.phone || 'No phone'}</div>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{
                            padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 800,
                            background: u.role === 'SUPER_ADMIN' ? '#fef3c7' : u.role === 'DOCTOR' ? '#e0f2fe' : '#f1f5f9',
                            color: u.role === 'SUPER_ADMIN' ? '#b45309' : u.role === 'DOCTOR' ? '#0369a1' : '#334155'
                          }}>
                            {u.custom_role || u.role}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', color: '#334155', fontWeight: 600 }}>
                          {u.department_name || 'General Administration'}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          {u.is_active ? (
                            <span style={{ padding: '3px 8px', borderRadius: '12px', background: '#dcfce7', color: '#15803d', fontSize: '0.72rem', fontWeight: 800 }}>
                              ● Active
                            </span>
                          ) : (
                            <span style={{ padding: '3px 8px', borderRadius: '12px', background: '#f1f5f9', color: '#64748b', fontSize: '0.72rem', fontWeight: 800 }}>
                              ○ Deactivated
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8rem' }}>
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => setEditingUser(u)}
                              style={{ background: '#f1f5f9', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer', color: '#334155' }}
                              title="Edit User"
                            >
                              <Edit size={15} />
                            </button>

                            <button
                              onClick={() => handleResetPassword(u)}
                              style={{ background: '#fef3c7', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer', color: '#b45309' }}
                              title="Reset Password"
                            >
                              <KeyRound size={15} />
                            </button>

                            <button
                              onClick={() => handleToggleActive(u)}
                              style={{
                                background: u.is_active ? '#fef2f2' : '#dcfce7',
                                border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer',
                                color: u.is_active ? '#dc2626' : '#15803d'
                              }}
                              title={u.is_active ? 'Deactivate User' : 'Activate User'}
                            >
                              <Power size={15} />
                            </button>

                            <button
                              onClick={() => handleDeleteUser(u)}
                              style={{ background: '#fef2f2', border: 'none', padding: '6px', borderRadius: '6px', cursor: 'pointer', color: '#dc2626' }}
                              title="Delete Account"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: AUDIT LOGS */}
        {activeTab === 'audit' && (
          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1.25rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
              User Management System Audit Trail
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 12px' }}>Timestamp</th>
                  <th style={{ padding: '10px 12px' }}>Super Admin</th>
                  <th style={{ padding: '10px 12px' }}>Target Email</th>
                  <th style={{ padding: '10px 12px' }}>Action</th>
                  <th style={{ padding: '10px 12px' }}>Audit Details</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map(log => (
                  <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 12px', color: '#64748b', fontSize: '0.8rem' }}>
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>{log.performed_by_name}</td>
                    <td style={{ padding: '10px 12px', color: '#2563eb', fontWeight: 600 }}>{log.target_email}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ padding: '3px 8px', borderRadius: '4px', background: '#f1f5f9', fontWeight: 800, fontSize: '0.72rem', color: '#334155' }}>
                        {log.action_display}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', color: '#475569' }}>{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* MODAL 1: CREATE NEW USER */}
        {showCreateModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '520px', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>Create New Staff User</h3>
                <button onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}><X size={20} /></button>
              </div>

              <form onSubmit={handleCreateUser}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>First Name *</label>
                    <input name="first_name" className="form-control" placeholder="Dr. Sarah" required />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Last Name *</label>
                    <input name="last_name" className="form-control" placeholder="Ahmed" required />
                  </div>
                </div>

                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Email (Login Username) *</label>
                  <input type="email" name="email" className="form-control" placeholder="sarah.ahmed@medcare.com" required />
                </div>

                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Phone Number</label>
                  <input name="phone" className="form-control" placeholder="+92 300 1234567" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Assign System Role *</label>
                    <select name="role" className="form-control" required defaultValue="DOCTOR">
                      {SYSTEM_ROLES.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Department</label>
                    <select name="department_id" className="form-control">
                      <option value="">None / General</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>
                    Initial Password (Leave blank to auto-generate)
                  </label>
                  <input type="password" name="password" className="form-control" placeholder="Auto-generated secure temp password" />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Create User Account</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: CREATED CREDENTIALS CARD */}
        {createdCredentialsModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(4px)', zIndex: 2100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '440px', padding: '1.75rem', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
              <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
                <CheckCircle2 size={48} color="#16a34a" style={{ margin: '0 auto 0.5rem' }} />
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>Account Created Successfully</h3>
                <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 0' }}>
                  Share these login credentials with <strong>{createdCredentialsModal.full_name}</strong>:
                </p>
              </div>

              <div style={{ background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Login Email</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>{createdCredentialsModal.email}</div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Temporary Password</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#2563eb', fontFamily: 'monospace', letterSpacing: '0.05em' }}>
                    {createdCredentialsModal.temp_password}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={() => copyToClipboard(`HMS Login:\nEmail: ${createdCredentialsModal.email}\nTemp Password: ${createdCredentialsModal.temp_password}`)}
                  className="btn btn-primary"
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  <Copy size={16} /> {copied ? 'Copied!' : 'Copy Credentials'}
                </button>
                <button onClick={() => setCreatedCredentialsModal(null)} className="btn btn-ghost">Done</button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 3: EDIT USER */}
        {editingUser && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '480px', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>Edit User Account</h3>
                <button onClick={() => setEditingUser(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}><X size={20} /></button>
              </div>

              <form onSubmit={handleEditUser}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>First Name</label>
                    <input name="first_name" defaultValue={editingUser.first_name} className="form-control" required />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Last Name</label>
                    <input name="last_name" defaultValue={editingUser.last_name} className="form-control" required />
                  </div>
                </div>

                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Phone Number</label>
                  <input name="phone" defaultValue={editingUser.phone} className="form-control" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Role</label>
                    <select name="role" defaultValue={editingUser.role} className="form-control">
                      {SYSTEM_ROLES.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Department</label>
                    <select name="department_id" defaultValue={editingUser.department_id || ''} className="form-control">
                      <option value="">None / General</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setEditingUser(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 4: RESET PASSWORD RESULT */}
        {resetPasswordModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(4px)', zIndex: 2100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '420px', padding: '1.5rem', textAlign: 'center' }}>
              <KeyRound size={44} color="#b45309" style={{ margin: '0 auto 0.5rem' }} />
              <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>New Temporary Password</h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '4px 0 1rem' }}>
                Password for <strong>{resetPasswordModal.full_name}</strong> has been reset.
              </p>

              <div style={{ background: '#fffbe6', borderRadius: '10px', border: '1px solid #ffe58f', padding: '1rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#d97706', fontFamily: 'monospace', letterSpacing: '0.05em' }}>
                  {resetPasswordModal.temp_password}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  onClick={() => copyToClipboard(resetPasswordModal.temp_password)}
                  className="btn btn-primary"
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  <Copy size={16} /> Copy Password
                </button>
                <button onClick={() => setResetPasswordModal(null)} className="btn btn-ghost">Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
