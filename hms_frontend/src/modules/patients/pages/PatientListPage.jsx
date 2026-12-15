import { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { useGetPatientsQuery, useUpdatePatientMutation, useDeletePatientMutation } from '../services/patientApi'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectUserRole } from '../../auth/store/authSlice'
import toast from 'react-hot-toast'
import SearchBar from '../../../shared/components/common/SearchBar'
import { Search, Plus, Edit3, Trash2, Eye, Download, X, AlertTriangle, UserCheck } from 'lucide-react'

export default function PatientListPage() {
  const navigate = useNavigate()
  const userRole = useSelector(selectUserRole)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  // Modals state
  const [editingPatient, setEditingPatient] = useState(null)
  const [deletingPatient, setDeletingPatient] = useState(null)

  const { data, isLoading, isFetching } = useGetPatientsQuery({ page, search })
  const [updatePatient, { isLoading: isUpdating }] = useUpdatePatientMutation()
  const [deletePatient, { isLoading: isDeleting }] = useDeletePatientMutation()

  // Handlers
  const handleEditSubmit = async (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const payload = {
      id: editingPatient.id,
      first_name: formData.get('first_name'),
      last_name: formData.get('last_name'),
      dob: formData.get('dob'),
      gender: formData.get('gender'),
      blood_group: formData.get('blood_group'),
      phone: formData.get('phone'),
      cnic: formData.get('cnic'),
      city: formData.get('city'),
      address: formData.get('address'),
    }

    try {
      await updatePatient(payload).unwrap()
      toast.success(`Patient ${payload.first_name} ${payload.last_name} updated!`)
      setEditingPatient(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to update patient')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingPatient) return
    try {
      await deletePatient(deletingPatient.id).unwrap()
      toast.success(`Patient record deleted`)
      setDeletingPatient(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to delete patient')
    }
  }

  const isStaffOrAdmin = ['ADMIN', 'RECEPTIONIST', 'DOCTOR'].includes(userRole)
  const isAdmin = userRole === 'ADMIN'

  return (
    <DashboardLayout title="Patient Management">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Patients Directory
          </h1>
          <p className="text-muted text-sm">
            {data?.count || 0} registered patients in system
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {isStaffOrAdmin && (
            <button className="btn btn-primary" onClick={() => navigate('register')} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Plus size={18} /> Register Patient
            </button>
          )}
        </div>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <SearchBar
          placeholder="Search patients by name, MRN, CNIC, or phone number..."
          value={search}
          onChange={(val) => { setSearch(val); setPage(1); }}
          loading={isFetching}
        />
      </div>

      <div className="card" style={{ padding: 0 }}>
        {isLoading || isFetching ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }} />
            <p className="text-muted">Loading patient records...</p>
          </div>
        ) : (
          <div className="table-wrapper" style={{ borderRadius: 'var(--radius-lg)' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>MRN</th>
                  <th>Full Name</th>
                  <th>Age / Gender</th>
                  <th>Blood Group</th>
                  <th>Phone</th>
                  <th>City</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.results?.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                      No patients found matching "{search}"
                    </td>
                  </tr>
                ) : (
                  data?.results?.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <span style={{ fontFamily: 'monospace', color: 'var(--color-accent-primary)', fontSize: '0.85rem', fontWeight: 600 }}>
                          {p.mrn}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{p.full_name}</div>
                        {p.is_vip && <span className="badge badge-warning" style={{ fontSize: '0.65rem' }}>⭐ VIP</span>}
                      </td>
                      <td>
                        <span>{p.age}y</span>
                        <span className="text-muted text-sm" style={{ marginLeft: '0.5rem' }}>
                          {p.gender === 'M' ? 'Male' : p.gender === 'F' ? 'Female' : 'Other'}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-info">{p.blood_group || '—'}</span>
                      </td>
                      <td className="text-sm">{p.phone}</td>
                      <td className="text-sm text-muted">{p.city || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <Link to={`${p.id}`} className="btn btn-ghost btn-sm" title="View Patient Profile" style={{ padding: '6px' }}>
                            <Eye size={16} />
                          </Link>
                          {isStaffOrAdmin && (
                            <button
                              className="btn btn-ghost btn-sm"
                              title="Edit Patient"
                              onClick={() => setEditingPatient(p)}
                              style={{ padding: '6px' }}
                            >
                              <Edit3 size={16} color="var(--color-accent-secondary)" />
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              className="btn btn-ghost btn-sm"
                              title="Delete Patient"
                              onClick={() => setDeletingPatient(p)}
                              style={{ padding: '6px' }}
                            >
                              <Trash2 size={16} color="var(--color-accent-danger)" />
                            </button>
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

        {data && data.total_pages > 1 && (
          <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)' }}>
            <span className="text-sm text-muted">
              Page {page} of {data.total_pages} — {data.count} total patients
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                ← Prev
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= data.total_pages}>
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* EDIT PATIENT MODAL */}
      {editingPatient && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 650 }}>
            <div className="modal-header">
              <h3 className="card-title">Edit Patient Record ({editingPatient.mrn})</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditingPatient(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input className="form-control" name="first_name" defaultValue={editingPatient.first_name || editingPatient.full_name?.split(' ')[0]} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input className="form-control" name="last_name" defaultValue={editingPatient.last_name || editingPatient.full_name?.split(' ')[1] || ''} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input type="date" className="form-control" name="dob" defaultValue={editingPatient.dob} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="form-control" name="gender" defaultValue={editingPatient.gender || 'M'}>
                      <option value="M">Male</option>
                      <option value="F">Female</option>
                      <option value="O">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Group</label>
                    <select className="form-control" name="blood_group" defaultValue={editingPatient.blood_group || ''}>
                      <option value="">Unknown</option>
                      {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(bg => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input className="form-control" name="phone" defaultValue={editingPatient.phone} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">CNIC</label>
                    <input className="form-control" name="cnic" defaultValue={editingPatient.cnic || ''} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input className="form-control" name="city" defaultValue={editingPatient.city || ''} />
                  </div>
                </div>
                <div className="form-group" style={{ marginTop: '0.75rem' }}>
                  <label className="form-label">Address</label>
                  <textarea className="form-control" name="address" rows={2} defaultValue={editingPatient.address || ''} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setEditingPatient(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isUpdating}>
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingPatient && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={22} color="var(--color-accent-danger)" />
                <h3 className="card-title" style={{ color: 'var(--color-accent-danger)' }}>Delete Patient Record</h3>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setDeletingPatient(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete patient record for <strong>{deletingPatient.full_name}</strong> (MRN: <code>{deletingPatient.mrn}</code>)?</p>
              <p className="text-muted text-sm" style={{ marginTop: '0.5rem' }}>This action cannot be undone.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeletingPatient(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDeleteConfirm} disabled={isDeleting}>
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
