import { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import {
  useGetStaffQuery,
  useGetDepartmentsQuery,
  useUpdateStaffMutation,
  useDeleteStaffMutation
} from '../services/staffApi'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectUserRole } from '../../auth/store/authSlice'
import toast from 'react-hot-toast'
import SearchBar from '../../../shared/components/common/SearchBar'
import StaffIdCardModal from '../../../shared/components/common/StaffIdCardModal'
import {
  Search,
  UserPlus,
  Edit,
  Trash2,
  Stethoscope,
  Filter,
  X,
  AlertTriangle,
  CheckCircle2,
  Building2,
  ShieldAlert,
  IdCard
} from 'lucide-react'

export default function StaffListPage() {
  const navigate = useNavigate()
  const currentUserRole = useSelector(selectUserRole)

  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [page, setPage] = useState(1)

  // Modals
  const [editingStaff, setEditingStaff] = useState(null)
  const [deactivatingStaff, setDeactivatingStaff] = useState(null)
  const [selectedStaffIdCard, setSelectedStaffIdCard] = useState(null)

  // API Queries & Mutations
  const { data: departments } = useGetDepartmentsQuery()
  const departmentsList = Array.isArray(departments) ? departments : departments?.results || []
  const { data: staffResponse, isLoading, isFetching, error, refetch } = useGetStaffQuery({
    search,
    department: departmentFilter || undefined,
    role: roleFilter || undefined,
    page
  })

  const staffList = Array.isArray(staffResponse) ? staffResponse : (staffResponse?.results || [])
  const totalCount = staffResponse?.count ?? staffList.length
  const totalPages = staffResponse?.total_pages || Math.ceil(totalCount / 20) || 1

  const [updateStaff, { isLoading: isUpdating }] = useUpdateStaffMutation()
  const [deleteStaff, { isLoading: isDeleting }] = useDeleteStaffMutation()

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      id: editingStaff.id,
      first_name: fd.get('first_name'),
      last_name: fd.get('last_name'),
      phone: fd.get('phone'),
      cnic: fd.get('cnic'),
      department: fd.get('department') || null,
      designation: fd.get('designation'),
      qualification: fd.get('qualification'),
      consultation_fee: fd.get('consultation_fee') ? parseFloat(fd.get('consultation_fee')) : 0,
      is_active: fd.get('is_active') === 'true',
    }

    try {
      await updateStaff(payload).unwrap()
      toast.success(`Staff member ${payload.first_name} ${payload.last_name} updated!`)
      setEditingStaff(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to update staff member')
    }
  }

  const handleToggleActiveStatus = async () => {
    if (!deactivatingStaff) return
    try {
      if (deactivatingStaff.is_active) {
        await updateStaff({ id: deactivatingStaff.id, is_active: false }).unwrap()
        toast.success(`Staff member ${deactivatingStaff.full_name} deactivated`)
      } else {
        await updateStaff({ id: deactivatingStaff.id, is_active: true }).unwrap()
        toast.success(`Staff member ${deactivatingStaff.full_name} activated`)
      }
      setDeactivatingStaff(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to update staff status')
    }
  }

  const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(currentUserRole)

  return (
    <DashboardLayout title="Doctor & Staff Management">
      {/* Top Action Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Doctor & Staff Management
          </h1>
          <p className="text-muted text-sm">
            {totalCount} registered staff & clinical members
          </p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => navigate('register')} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <UserPlus size={18} /> Register Staff Member
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <SearchBar
              placeholder="Search staff by name, Employee ID, CNIC, or phone..."
              value={search}
              onChange={(val) => { setSearch(val); setPage(1); }}
              loading={isFetching}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <select
              className="form-control"
              value={departmentFilter}
              onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1); }}
              style={{ width: 180 }}
            >
              <option value="">All Departments</option>
              {departmentsList.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select
              className="form-control"
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
              style={{ width: 160 }}
            >
              <option value="">All System Roles</option>
              <option value="DOCTOR">Doctor</option>
              <option value="NURSE">Nurse</option>
              <option value="RECEPTIONIST">Receptionist</option>
              <option value="PHARMACIST">Pharmacist</option>
              <option value="LAB_TECHNICIAN">Lab Technician</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
        </div>
      </div>

      {/* Staff Table */}
      <div className="card" style={{ padding: 0 }}>
        {isLoading || isFetching ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }} />
            <p className="text-muted">Loading hospital staff records...</p>
          </div>
        ) : error ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <AlertTriangle size={32} color="var(--color-accent-danger)" style={{ margin: '0 auto 0.5rem' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>
              {error?.status === 401 ? 'Session Expired / Logged Out' : 'Failed to Load Staff Directory'}
            </h3>
            <p className="text-muted text-sm" style={{ marginBottom: '1rem' }}>
              {error?.status === 401 ? 'Please log out and log in again to refresh your access token.' : (error?.data?.detail || 'Could not fetch staff records.')}
            </p>
            <button className="btn btn-primary btn-sm" onClick={() => refetch()}>
              Retry Request
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee ID</th>
                  <th>Full Name</th>
                  <th>Role & Designation</th>
                  <th>Department</th>
                  <th>Consultation Fee</th>
                  <th>Contact Phone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staffList.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                      No staff members found matching criteria.
                    </td>
                  </tr>
                ) : (
                  staffList.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <span style={{ fontFamily: 'monospace', color: 'var(--color-accent-primary)', fontSize: '0.85rem', fontWeight: 600 }}>
                          {s.employee_id}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{s.full_name}</div>
                        <div className="text-muted text-xs">{s.email}</div>
                      </td>
                      <td>
                        <span className={`badge ${s.role === 'DOCTOR' ? 'badge-royal' : s.role === 'ADMIN' ? 'badge-pink' : 'badge-info'}`}>
                          {s.role || 'STAFF'}
                        </span>
                        <div className="text-xs text-muted" style={{ marginTop: '2px', textTransform: 'capitalize' }}>{s.designation}</div>
                      </td>
                      <td className="text-sm">{s.department_name || '—'}</td>
                      <td>
                        {s.role === 'DOCTOR' ? (
                          <span style={{ fontWeight: 600, color: 'var(--color-accent-primary)' }}>
                            PKR {Number(s.consultation_fee || 0).toLocaleString()}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="text-sm">{s.phone}</td>
                      <td>
                        {s.is_active ? (
                          <span className="badge badge-success">Active</span>
                        ) : (
                          <span className="badge badge-danger">Inactive</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            title="View & Download Staff ID Card"
                            onClick={() => setSelectedStaffIdCard(s)}
                            style={{ padding: '6px' }}
                          >
                            <IdCard size={16} color="var(--color-accent-primary)" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                className="btn btn-ghost btn-sm"
                                title="Edit Staff Member"
                                onClick={() => setEditingStaff(s)}
                                style={{ padding: '6px' }}
                              >
                                <Edit3 size={16} color="var(--color-accent-secondary)" />
                              </button>
                              <button
                                className="btn btn-ghost btn-sm"
                                title={s.is_active ? 'Deactivate Staff' : 'Activate Staff'}
                                onClick={() => setDeactivatingStaff(s)}
                                style={{ padding: '6px' }}
                              >
                                <AlertTriangle size={16} color={s.is_active ? 'var(--color-accent-warning)' : 'var(--color-accent-success)'} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)' }}>
            <span className="text-sm text-muted">
              Page {page} of {totalPages} — {totalCount} staff members
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                ← Prev
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= staffResponse.total_pages}>
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* EDIT STAFF MODAL */}
      {editingStaff && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 650 }}>
            <div className="modal-header">
              <h3 className="card-title">Edit Staff Profile ({editingStaff.employee_id})</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditingStaff(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input className="form-control" name="first_name" defaultValue={editingStaff.first_name || editingStaff.full_name?.split(' ')[0]} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input className="form-control" name="last_name" defaultValue={editingStaff.last_name || editingStaff.full_name?.split(' ')[1] || ''} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input className="form-control" name="phone" defaultValue={editingStaff.phone} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">CNIC</label>
                    <input className="form-control" name="cnic" defaultValue={editingStaff.cnic || ''} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <select className="form-control" name="department" defaultValue={editingStaff.department || ''}>
                      <option value="">No Department</option>
                      {departmentsList.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Designation</label>
                    <select className="form-control" name="designation" defaultValue={editingStaff.designation || 'consultant'}>
                      <option value="consultant">Consultant Doctor</option>
                      <option value="specialist">Specialist</option>
                      <option value="resident">Resident Doctor</option>
                      <option value="head_nurse">Head Nurse</option>
                      <option value="nurse">Staff Nurse</option>
                      <option value="receptionist">Receptionist</option>
                      <option value="pharmacist">Pharmacist</option>
                      <option value="lab_tech">Lab Technician</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Qualification</label>
                    <input className="form-control" name="qualification" defaultValue={editingStaff.qualification || ''} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Consultation Fee (PKR)</label>
                    <input type="number" className="form-control" name="consultation_fee" defaultValue={editingStaff.consultation_fee || 0} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-control" name="is_active" defaultValue={editingStaff.is_active ? 'true' : 'false'}>
                      <option value="true">Active</option>
                      <option value="false">Inactive / Deactivated</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setEditingStaff(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isUpdating}>
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEACTIVATE / ACTIVATE CONFIRMATION MODAL */}
      {deactivatingStaff && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={22} color="var(--color-accent-warning)" />
                <h3 className="card-title">
                  {deactivatingStaff.is_active ? 'Deactivate Staff Profile' : 'Activate Staff Profile'}
                </h3>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setDeactivatingStaff(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>
                Are you sure you want to {deactivatingStaff.is_active ? 'deactivate' : 'activate'} staff profile for <strong>{deactivatingStaff.full_name}</strong> ({deactivatingStaff.employee_id})?
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeactivatingStaff(null)}>Cancel</button>
              <button className={`btn ${deactivatingStaff.is_active ? 'btn-danger' : 'btn-primary'}`} onClick={handleToggleActiveStatus}>
                Confirm {deactivatingStaff.is_active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        </div>
      )}

      <StaffIdCardModal
        isOpen={!!selectedStaffIdCard}
        onClose={() => setSelectedStaffIdCard(null)}
        staffData={selectedStaffIdCard}
      />
    </DashboardLayout>
  )
}
