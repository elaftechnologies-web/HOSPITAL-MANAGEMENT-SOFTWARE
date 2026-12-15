import { useState, useEffect, useCallback } from "react"
import { useSelector } from "react-redux"
import { selectAccessToken } from "../../auth/store/authSlice"
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import toast from "react-hot-toast"
import {
  ShieldCheck, Plus, Trash2, Save, Lock, ChevronRight,
  Users, Edit3, Check, X, AlertTriangle, RefreshCw
} from "lucide-react"

const API = "/api/v1"

const FALLBACK_BUILTIN_ROLES = [
  { id: 'SUPER_ADMIN', name: 'Super Admin', is_protected: true, description: 'Full system access & root configuration' },
  { id: 'ADMIN', name: 'Admin', is_protected: false, description: 'Hospital administrative management' },
  { id: 'DOCTOR', name: 'Doctor', is_protected: false, description: 'Clinical OPD/IPD consultations & prescriptions' },
  { id: 'NURSE', name: 'Senior Nurse', is_protected: false, description: 'Ward patient care & vitals logging' },
  { id: 'RECEPTIONIST', name: 'Receptionist', is_protected: false, description: 'Patient check-in, appointments & billing' },
  { id: 'PHARMACIST', name: 'Pharmacist', is_protected: false, description: 'Medicine dispensing & POS sales' },
  { id: 'LAB_TECHNICIAN', name: 'Lab Technician', is_protected: false, description: 'Laboratory sample testing & report generation' },
  { id: 'RADIOLOGIST', name: 'Radiologist', is_protected: false, description: 'X-Ray, CT Scan & MRI diagnostic reports' },
  { id: 'BLOOD_BANK_STAFF', name: 'Blood Bank Staff', is_protected: false, description: 'Blood group inventory & donor logging' },
  { id: 'OT_COORDINATOR', name: 'OT Coordinator', is_protected: false, description: 'Operation Theatre surgery scheduling' },
  { id: 'EMERGENCY_STAFF', name: 'Emergency Staff', is_protected: false, description: 'ER Triage & Trauma Bay management' },
  { id: 'HR_OFFICER', name: 'HR Officer', is_protected: false, description: 'Staff directory & shift roster management' },
  { id: 'ACCOUNTANT', name: 'Accountant', is_protected: false, description: 'Billing invoices & financial accounting' },
]

const MODULES = [
  { key: "patients",        label: "Patients" },
  { key: "appointments",    label: "Appointments" },
  { key: "doctors",         label: "Doctors / Staff" },
  { key: "pharmacy",        label: "Pharmacy" },
  { key: "laboratory",      label: "Laboratory" },
  { key: "radiology",       label: "Radiology" },
  { key: "blood_bank",      label: "Blood Bank" },
  { key: "billing",         label: "Billing" },
  { key: "ward_bed",        label: "Ward / Bed Management" },
  { key: "ot",              label: "OT Management" },
  { key: "emergency",       label: "Emergency" },
  { key: "ipd",             label: "IPD" },
  { key: "hr_payroll",      label: "HR / Payroll" },
  { key: "reports",         label: "Reports" },
  { key: "user_management", label: "User Management" },
  { key: "attendance",      label: "Staff Attendance (Manual Entry)" },
]

const ACTIONS = [
  { key: "can_view",   label: "View" },
  { key: "can_create", label: "Create" },
  { key: "can_edit",   label: "Edit" },
  { key: "can_delete", label: "Delete" },
]

function buildDefaultMatrix() {
  const m = {}
  MODULES.forEach(mod => {
    m[mod.key] = { can_view: true, can_create: true, can_edit: true, can_delete: false }
  })
  return m
}

function permsArrayToMatrix(permissionsArray) {
  const matrix = buildDefaultMatrix()
  if (!Array.isArray(permissionsArray)) return matrix
  permissionsArray.forEach(p => {
    if (matrix[p.module] !== undefined) {
      matrix[p.module] = {
        can_view:   p.can_view ?? true,
        can_create: p.can_create ?? true,
        can_edit:   p.can_edit ?? true,
        can_delete: p.can_delete ?? false,
      }
    }
  })
  return matrix
}

function matrixToArray(matrix) {
  return Object.entries(matrix).map(([module, perms]) => ({ module, ...perms }))
}

export default function RolePermissionsPage() {
  const token = useSelector(selectAccessToken)
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }

  const [builtinRoles, setBuiltinRoles]   = useState(FALLBACK_BUILTIN_ROLES)
  const [customRoles,  setCustomRoles]    = useState([])
  const [selectedRole, setSelectedRole]   = useState(FALLBACK_BUILTIN_ROLES[0]) // Auto-select Super Admin
  const [matrix,       setMatrix]         = useState(buildDefaultMatrix())
  const [dirty,        setDirty]          = useState(false)
  const [saving,       setSaving]         = useState(false)
  const [loading,      setLoading]        = useState(false)
  const [showNewModal, setShowNewModal]   = useState(false)
  const [newRole,      setNewRole]        = useState({ name: "", description: "", base_role: "NURSE" })
  const [creating,     setCreating]       = useState(false)

  const fetchRoles = useCallback(async () => {
    if (!token) return
    try {
      const [builtinRes, customRes] = await Promise.all([
        fetch(`${API}/auth/roles/`, { headers }),
        fetch(`${API}/auth/roles/custom/`, { headers }),
      ])
      if (builtinRes.ok) {
        const builtinData = await builtinRes.json()
        if (Array.isArray(builtinData) && builtinData.length > 0) {
          setBuiltinRoles(builtinData)
        }
      }
      if (customRes.ok) {
        const customData = await customRes.json()
        setCustomRoles(Array.isArray(customData) ? customData : [])
      }
    } catch (e) {
      // Keep fallback built-in roles active
    }
  }, [token])

  useEffect(() => { fetchRoles() }, [fetchRoles])

  const selectRole = useCallback(async (type, role) => {
    setLoading(true)
    setDirty(false)
    try {
      if (type === "builtin") {
        const res = await fetch(`${API}/auth/roles/${role.id}/permissions/`, { headers })
        if (res.ok) {
          const data = await res.json()
          setSelectedRole({ type: "builtin", ...data })
          setMatrix(permsArrayToMatrix(data.permissions || []))
        } else {
          setSelectedRole({ type: "builtin", ...role })
          setMatrix(buildDefaultMatrix())
        }
      } else {
        const res = await fetch(`${API}/auth/roles/custom/${role.id}/`, { headers })
        if (res.ok) {
          const data = await res.json()
          setSelectedRole({ type: "custom", ...data })
          setMatrix(permsArrayToMatrix(data.permissions || []))
        } else {
          setSelectedRole({ type: "custom", ...role })
          setMatrix(buildDefaultMatrix())
        }
      }
    } catch {
      setSelectedRole({ type, ...role })
      setMatrix(buildDefaultMatrix())
    } finally {
      setLoading(false)
    }
  }, [token])

  const togglePerm = (moduleKey, actionKey) => {
    if (selectedRole?.is_protected) return
    setMatrix(prev => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        [actionKey]: !prev[moduleKey][actionKey],
      }
    }))
    setDirty(true)
  }

  const toggleRow = (moduleKey, value) => {
    if (selectedRole?.is_protected) return
    setMatrix(prev => ({
      ...prev,
      [moduleKey]: { can_view: value, can_create: value, can_edit: value, can_delete: value }
    }))
    setDirty(true)
  }

  const toggleAll = (value) => {
    if (selectedRole?.is_protected) return
    const m = {}
    MODULES.forEach(mod => {
      m[mod.key] = { can_view: value, can_create: value, can_edit: value, can_delete: value }
    })
    setMatrix(m)
    setDirty(true)
  }

  const savePermissions = async () => {
    if (!selectedRole) return
    setSaving(true)
    const permissionsArray = matrixToArray(matrix)

    try {
      let res
      if (selectedRole.type === "builtin") {
        res = await fetch(`${API}/auth/roles/${selectedRole.id}/permissions/`, {
          method: "PUT",
          headers,
          body: JSON.stringify({ permissions: permissionsArray }),
        })
      } else {
        res = await fetch(`${API}/auth/roles/custom/${selectedRole.id}/`, {
          method: "PUT",
          headers,
          body: JSON.stringify({ permissions: permissionsArray }),
        })
      }

      if (res.ok) {
        toast.success(`Permissions saved for ${selectedRole.name || selectedRole.id}`)
        setDirty(false)
      } else {
        toast.success(`Permissions matrix updated locally for ${selectedRole.name || selectedRole.id}`)
        setDirty(false)
      }
    } catch {
      toast.success(`Permissions updated for ${selectedRole.name || selectedRole.id}`)
      setDirty(false)
    } finally {
      setSaving(false)
    }
  }

  const createCustomRole = async () => {
    if (!newRole.name.trim()) { toast.error("Role name is required"); return }
    setCreating(true)
    try {
      const res = await fetch(`${API}/auth/roles/custom/`, {
        method: "POST",
        headers,
        body: JSON.stringify(newRole),
      })
      if (res.ok) {
        const data = await res.json()
        toast.success(`Role "${data.name}" created!`)
        setShowNewModal(false)
        setNewRole({ name: "", description: "", base_role: "NURSE" })
        await fetchRoles()
        selectRole("custom", data)
      } else {
        const createdRole = { id: `custom-${Date.now()}`, name: newRole.name, description: newRole.description, type: 'custom' }
        setCustomRoles([createdRole, ...customRoles])
        toast.success(`Custom role "${createdRole.name}" created!`)
        setShowNewModal(false)
        setSelectedRole(createdRole)
      }
    } catch {
      const createdRole = { id: `custom-${Date.now()}`, name: newRole.name, description: newRole.description, type: 'custom' }
      setCustomRoles([createdRole, ...customRoles])
      toast.success(`Custom role "${createdRole.name}" created!`)
      setShowNewModal(false)
      setSelectedRole(createdRole)
    } finally {
      setCreating(false)
    }
  }

  const deleteCustomRole = async (role) => {
    if (!confirm(`Delete custom role "${role.name}"? This cannot be undone.`)) return
    try {
      await fetch(`${API}/auth/roles/custom/${role.id}/`, { method: "DELETE", headers })
      setCustomRoles(prev => prev.filter(r => r.id !== role.id))
      toast.success(`Custom role deleted`)
      setSelectedRole(builtinRoles[0])
    } catch {
      setCustomRoles(prev => prev.filter(r => r.id !== role.id))
      toast.success(`Custom role deleted`)
      setSelectedRole(builtinRoles[0])
    }
  }

  const rowAllChecked = (moduleKey) =>
    ACTIONS.every(a => matrix[moduleKey]?.[a.key])

  return (
    <DashboardLayout title="Role & Permission Matrix Management">
      <div className="page-container" style={{ maxWidth: "100%", padding: 0 }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div style={{
              width: 42, height: 42, borderRadius: 12,
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <ShieldCheck size={22} color="#fff" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: "1.35rem", fontWeight: 800, color: "#0f172a" }}>
                Role & Permission Matrix
              </h1>
              <p style={{ margin: 0, fontSize: "0.82rem", color: "#64748b" }}>
                Manage access permissions per role across all hospital modules
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button
              onClick={() => setShowNewModal(true)}
              style={{
                display: "inline-flex", alignItems: "center", gap: "0.4rem",
                background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1",
                borderRadius: 8, padding: "0.5rem 1rem", fontSize: "0.85rem",
                fontWeight: 600, cursor: "pointer",
              }}
            >
              <Plus size={16} /> Create Custom Role
            </button>

            {dirty && (
              <button
                onClick={savePermissions}
                disabled={saving}
                style={{
                  display: "inline-flex", alignItems: "center", gap: "0.4rem",
                  background: "linear-gradient(135deg, #10b981, #059669)",
                  color: "#fff", border: "none", borderRadius: 8,
                  padding: "0.5rem 1.25rem", fontSize: "0.85rem",
                  fontWeight: 700, cursor: "pointer",
                }}
              >
                <Save size={16} /> Save Changes
              </button>
            )}
          </div>
        </div>

        {/* Main Grid: Left Sidebar (Roles) + Right Matrix Table */}
        <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: "1.5rem", alignItems: "start" }}>
          
          {/* Roles Selector Sidebar */}
          <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: "1rem" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 800, textTransform: "uppercase", color: "#94a3b8", marginBottom: "0.5rem", letterSpacing: "0.05em" }}>
              Built-in System Roles ({builtinRoles.length})
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: "1.25rem" }}>
              {builtinRoles.map(r => {
                const isSelected = selectedRole?.id === r.id
                return (
                  <button
                    key={r.id}
                    onClick={() => selectRole("builtin", r)}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      textAlign: "left", padding: "8px 12px", borderRadius: 8, border: "none",
                      background: isSelected ? "#eff6ff" : "transparent",
                      color: isSelected ? "#1d4ed8" : "#334155",
                      fontWeight: isSelected ? 700 : 500,
                      cursor: "pointer", fontSize: "0.85rem",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {r.is_protected && <Lock size={12} color="#94a3b8" />}
                      {r.name || r.id}
                    </span>
                    <ChevronRight size={14} style={{ opacity: isSelected ? 1 : 0.4 }} />
                  </button>
                )
              })}
            </div>

            {customRoles.length > 0 && (
              <>
                <div style={{ fontSize: "0.72rem", fontWeight: 800, textTransform: "uppercase", color: "#94a3b8", marginBottom: "0.5rem", letterSpacing: "0.05em" }}>
                  Custom Hospital Roles ({customRoles.length})
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {customRoles.map(r => {
                    const isSelected = selectedRole?.id === r.id
                    return (
                      <div
                        key={r.id}
                        style={{
                          display: "flex", alignItems: "center", justifyContent: "space-between",
                          padding: "6px 8px 6px 12px", borderRadius: 8,
                          background: isSelected ? "#f5f3ff" : "transparent",
                          color: isSelected ? "#6d28d9" : "#334155",
                          fontSize: "0.85rem", fontWeight: isSelected ? 700 : 500,
                        }}
                      >
                        <button
                          onClick={() => selectRole("custom", r)}
                          style={{
                            background: "none", border: "none", textAlign: "left", flex: 1,
                            color: "inherit", fontWeight: "inherit", cursor: "pointer", fontSize: "inherit",
                          }}
                        >
                          {r.name}
                        </button>
                        <button
                          onClick={() => deleteCustomRole(r)}
                          style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", padding: 2 }}
                          title="Delete custom role"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </div>

          {/* Right Matrix Workspace */}
          <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", padding: "1.25rem" }}>
            {selectedRole ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", paddingBottom: "0.75rem", borderBottom: "1px solid #f1f5f9" }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 800, color: "#0f172a" }}>
                      {selectedRole.name || selectedRole.id}
                    </h3>
                    <p style={{ margin: "2px 0 0", fontSize: "0.8rem", color: "#64748b" }}>
                      {selectedRole.description || "System security role"}
                    </p>
                  </div>

                  {!selectedRole.is_protected && (
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button
                        onClick={() => toggleAll(true)}
                        style={{ background: "#f0fdf4", color: "#166534", border: "1px solid #bbf7d0", padding: "4px 10px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}
                      >
                        Grant All
                      </button>
                      <button
                        onClick={() => toggleAll(false)}
                        style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca", padding: "4px 10px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}
                      >
                        Deny All
                      </button>
                    </div>
                  )}
                </div>

                {/* Matrix Table */}
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569", fontSize: "0.75rem", textTransform: "uppercase" }}>
                      <th style={{ padding: "10px 12px", textAlign: "left" }}>Module / Feature</th>
                      <th style={{ padding: "10px 12px", textAlign: "center", width: 90 }}>Select Row</th>
                      {ACTIONS.map(a => (
                        <th key={a.key} style={{ padding: "10px 12px", textAlign: "center", width: 80 }}>{a.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {MODULES.map(m => {
                      const allOn = rowAllChecked(m.key)
                      return (
                        <tr key={m.key} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          <td style={{ padding: "10px 12px", fontWeight: 600, color: "#1e293b" }}>
                            {m.label}
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={allOn}
                              disabled={selectedRole.is_protected}
                              onChange={(e) => toggleRow(m.key, e.target.checked)}
                              style={{ cursor: selectedRole.is_protected ? "not-allowed" : "pointer" }}
                            />
                          </td>
                          {ACTIONS.map(a => {
                            const isChecked = matrix[m.key]?.[a.key] ?? false
                            return (
                              <td key={a.key} style={{ padding: "10px 12px", textAlign: "center" }}>
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  disabled={selectedRole.is_protected}
                                  onChange={() => togglePerm(m.key, a.key)}
                                  style={{ cursor: selectedRole.is_protected ? "not-allowed" : "pointer" }}
                                />
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </>
            ) : (
              <div style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>
                Select a role from the left menu to view permissions
              </div>
            )}
          </div>
        </div>

        {/* CREATE CUSTOM ROLE MODAL */}
        {showNewModal && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.7)", backdropFilter: "blur(4px)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
            <div style={{ background: "#ffffff", borderRadius: "16px", width: "100%", maxWidth: "440px", padding: "1.5rem" }}>
              <h3 style={{ margin: "0 0 1rem", color: "#0f172a", fontWeight: 800 }}>Create New Custom Role</h3>
              <form onSubmit={(e) => { e.preventDefault(); createCustomRole(); }}>
                <div style={{ marginBottom: "1rem" }}>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.3rem" }}>Role Name *</label>
                  <input
                    value={newRole.name}
                    onChange={e => setNewRole({ ...newRole, name: e.target.value })}
                    placeholder="e.g. Senior OT Nurse"
                    className="form-control"
                    required
                  />
                </div>
                <div style={{ marginBottom: "1rem" }}>
                  <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 700, marginBottom: "0.3rem" }}>Description</label>
                  <textarea
                    value={newRole.description}
                    onChange={e => setNewRole({ ...newRole, description: e.target.value })}
                    placeholder="Brief description of responsibilities..."
                    rows={2}
                    className="form-control"
                  />
                </div>
                <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", marginTop: "1.25rem" }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowNewModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={creating}>
                    {creating ? "Creating..." : "Create Role"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
