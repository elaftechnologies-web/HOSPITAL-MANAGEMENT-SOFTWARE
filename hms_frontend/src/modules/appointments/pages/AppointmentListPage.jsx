import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import {
  useGetAppointmentsQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useCancelAppointmentMutation,
  useCompleteAppointmentMutation,
  openTokenReceiptPdf,
} from '../services/appointmentApi'
import { useGetPatientsQuery } from '../../patients/services/patientApi'
import { useGetDoctorsQuery } from '../../staff/services/staffApi'
import toast from 'react-hot-toast'
import SearchBar from '../../../shared/components/common/SearchBar'
import {
  Calendar,
  Plus,
  Search,
  X,
  Clock,
  User,
  Stethoscope,
  Ticket,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  Edit3,
  Printer,
  RotateCcw,
  DollarSign,
} from 'lucide-react'

const TIME_SLOTS = [
  '09:00:00', '09:15:00', '09:30:00', '09:45:00',
  '10:00:00', '10:15:00', '10:30:00', '10:45:00',
  '11:00:00', '11:15:00', '11:30:00', '11:45:00',
  '12:00:00', '14:00:00', '14:30:00', '15:00:00',
  '15:30:00', '16:00:00', '16:30:00', '17:00:00'
]

export default function AppointmentListPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [doctorFilter, setDoctorFilter] = useState('')
  const [page, setPage] = useState(1)

  const navigate = useNavigate()

  // Modals state
  const [showBookModal, setShowBookModal] = useState(false)
  const [editingAppt, setEditingAppt] = useState(null)
  const [cancellingAppt, setCancellingAppt] = useState(null)
  // Post-booking print prompt
  const [bookedAppt, setBookedAppt] = useState(null) // { id, token_number, receipt_number }
  const [selectedDoctorId, setSelectedDoctorId] = useState('')
  const [feeAmount, setFeeAmount] = useState('500')

  // Queries
  const { data: apptResponse, isLoading, isFetching } = useGetAppointmentsQuery({
    search,
    status: statusFilter || undefined,
    date: dateFilter || undefined,
    doctor: doctorFilter || undefined,
    page
  })

  const { data: patientsData } = useGetPatientsQuery({ page: 1 })
  const { data: doctorsData } = useGetDoctorsQuery()
  const doctorsList = Array.isArray(doctorsData) ? doctorsData : doctorsData?.results || []

  const [createAppointment, { isLoading: isBooking }] = useCreateAppointmentMutation()
  const [updateAppointment, { isLoading: isUpdating }] = useUpdateAppointmentMutation()
  const [cancelAppointment, { isLoading: isCancelling }] = useCancelAppointmentMutation()
  const [completeAppointment] = useCompleteAppointmentMutation()

  const getErrorMessage = (err, fallback = 'Action failed') => {
    if (!err) return fallback
    const data = err.data
    if (data?.error?.message) {
      return data.error.message
    }
    if (data?.detail) {
      return typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail)
    }
    if (data?.message) {
      return data.message
    }
    if (typeof data === 'string') {
      return data
    }
    if (typeof data === 'object') {
      const msgs = []
      for (const [key, val] of Object.entries(data)) {
        if (key === 'success') continue
        if (key === 'error' && typeof val === 'object') {
          if (val.message) return val.message
          continue
        }
        const field = key.replace('_', ' ').toUpperCase()
        const strVal = Array.isArray(val) ? val.join(', ') : (typeof val === 'object' ? JSON.stringify(val) : String(val))
        msgs.push(`${field}: ${strVal}`)
      }
      if (msgs.length > 0) return msgs.join(' | ')
    }
    return fallback
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    if (!editingAppt) return
    const fd = new FormData(e.target)
    const payload = {
      id: editingAppt.id,
      appointment_date: fd.get('appointment_date'),
      slot_time: fd.get('slot_time'),
      appointment_type: fd.get('appointment_type'),
      chief_complaint: fd.get('chief_complaint'),
    }

    try {
      await updateAppointment(payload).unwrap()
      toast.success('Appointment details updated successfully!')
      setEditingAppt(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update appointment'))
    }
  }

  const handleBookSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      patient: fd.get('patient'),
      doctor: fd.get('doctor'),
      appointment_date: fd.get('appointment_date'),
      slot_time: fd.get('slot_time'),
      appointment_type: fd.get('appointment_type'),
      chief_complaint: fd.get('chief_complaint'),
      notes: fd.get('notes') || '',
      fee_amount: fd.get('fee_amount') || '0',
      payment_method: fd.get('payment_method') || 'cash',
    }

    try {
      const res = await createAppointment(payload).unwrap()
      const tokenNum = res.token?.token_number || res.token_number || '?'
      const receiptNum = res.token?.receipt?.receipt_number || res.receipt_number || ''
      toast.success(`✅ Booked! Token T-${String(tokenNum).padStart(3,'0')} • ${receiptNum}`)
      setShowBookModal(false)
      setBookedAppt({ id: res.id, token_number: tokenNum, receipt_number: receiptNum })
    } catch (err) {
      console.error('Book Appointment Error:', err)
      toast.error(getErrorMessage(err, 'Failed to book appointment'))
    }
  }

  const handleCancelConfirm = async (e) => {
    e.preventDefault()
    if (!cancellingAppt) return
    const fd = new FormData(e.target)
    const reason = fd.get('cancellation_reason') || 'Patient requested cancellation'

    try {
      await cancelAppointment({ id: cancellingAppt.id, cancellation_reason: reason }).unwrap()
      toast.success('Appointment cancelled')
      setCancellingAppt(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to cancel appointment'))
    }
  }

  const handleMarkComplete = async (apptId) => {
    try {
      await completeAppointment(apptId).unwrap()
      toast.success('Appointment marked as Completed')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status'))
    }
  }

  const getStatusBadge = (statusStr) => {
    switch (statusStr) {
      case 'confirmed': return <span className="badge badge-info">Confirmed</span>
      case 'in_progress': return <span className="badge badge-warning">In Consultation</span>
      case 'completed': return <span className="badge badge-success">Completed</span>
      case 'cancelled': return <span className="badge badge-danger">Cancelled</span>
      default: return <span className="badge badge-neutral">{statusStr}</span>
    }
  }

  return (
    <DashboardLayout title="Appointment Management">
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Appointments Directory
          </h1>
          <p className="text-muted text-sm">
            {apptResponse?.count || 0} scheduled appointments
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => { setSelectedDoctorId(''); setFeeAmount('500'); setShowBookModal(true); }} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Plus size={18} /> Book New Appointment
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <SearchBar
              placeholder="Search appointments by patient name, doctor, or token..."
              value={search}
              onChange={(val) => { setSearch(val); setPage(1); }}
              loading={isFetching}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="date"
              className="form-control"
              value={dateFilter}
              onChange={(e) => { setDateFilter(e.target.value); setPage(1); }}
              style={{ width: 160 }}
            />

            <select
              className="form-control"
              value={doctorFilter}
              onChange={(e) => { setDoctorFilter(e.target.value); setPage(1); }}
              style={{ width: 180 }}
            >
              <option value="">All Doctors</option>
              {doctorsList.map((d) => (
                <option key={d.id} value={d.id}>Dr. {d.full_name}</option>
              ))}
            </select>

            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              style={{ width: 160 }}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="in_progress">In Consultation</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Appointment Table */}
      <div className="card" style={{ padding: 0 }}>
        {isLoading || isFetching ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }} />
            <p className="text-muted">Loading appointments...</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Token #</th>
                  <th>Patient</th>
                  <th>Attending Doctor</th>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {apptResponse?.results?.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                      No appointments found matching criteria.
                    </td>
                  </tr>
                ) : (
                  apptResponse?.results?.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <span className="badge badge-royal" style={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>
                          #{a.token_number || 1}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{a.patient_name}</div>
                        <div className="text-xs text-muted">MRN: {a.patient_mrn} • {a.patient_phone}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>Dr. {a.doctor_name}</div>
                        <div className="text-xs text-muted">{a.department_name}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{a.appointment_date}</div>
                        <div className="text-xs text-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Clock size={12} /> {a.slot_time}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-neutral" style={{ textTransform: 'uppercase' }}>{a.appointment_type}</span>
                      </td>
                      <td>{getStatusBadge(a.status)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Print / Reprint OPD Token Receipt"
                            onClick={() => {
                              const token = localStorage.getItem('hms_access_token') || ''
                              openTokenReceiptPdf(a.id, token)
                            }}
                            style={{ padding: '6px' }}
                          >
                            <Printer size={16} color="#0f4c81" />
                          </button>
                          {a.status !== 'completed' && a.status !== 'cancelled' && (
                            <button
                              className="btn btn-ghost btn-sm"
                              title="Edit / Reschedule Appointment"
                              onClick={() => setEditingAppt(a)}
                              style={{ padding: '6px' }}
                            >
                              <Edit3 size={15} color="#f59e0b" />
                            </button>
                          )}
                          {a.status !== 'completed' && a.status !== 'cancelled' && (
                            <button
                              className="btn btn-ghost btn-sm"
                              title="Mark Completed"
                              onClick={() => handleMarkComplete(a.id)}
                              style={{ padding: '6px' }}
                            >
                              <CheckCircle2 size={16} color="var(--color-accent-success)" />
                            </button>
                          )}
                          {a.status !== 'cancelled' && a.status !== 'completed' && (
                            <button
                              className="btn btn-ghost btn-sm"
                              title="Cancel Appointment"
                              onClick={() => setCancellingAppt(a)}
                              style={{ padding: '6px' }}
                            >
                              <XCircle size={16} color="var(--color-accent-danger)" />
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

        {apptResponse && apptResponse.total_pages > 1 && (
          <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)' }}>
            <span className="text-sm text-muted">
              Page {page} of {apptResponse.total_pages} — {apptResponse.count} total appointments
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                ← Prev
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= apptResponse.total_pages}>
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* POST-BOOKING PRINT PROMPT BANNER */}
      {bookedAppt && (
        <div style={{
          position: 'fixed', top: '1.5rem', right: '1.5rem', zIndex: 9999,
          background: 'linear-gradient(135deg, #0f4c81 0%, #0284c7 100%)',
          color: '#fff', borderRadius: '14px', padding: '1.25rem 1.5rem',
          boxShadow: '0 12px 40px rgba(15,76,129,0.45)', minWidth: 320,
          display: 'flex', flexDirection: 'column', gap: '0.75rem',
          animation: 'slideIn 0.3s ease'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800, fontSize: '1rem' }}>
            <CheckCircle2 size={20} color="#34d399" />
            Appointment Booked!
          </div>
          <div style={{ fontSize: '0.82rem', opacity: 0.92 }}>
            <strong style={{ fontFamily: 'monospace', fontSize: '1.1rem' }}>
              T-{String(bookedAppt.token_number).padStart(3,'0')}
            </strong>
            &nbsp;•&nbsp;
            <span style={{ opacity: 0.8 }}>{bookedAppt.receipt_number}</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              id="btn-print-token-receipt"
              onClick={() => {
                const token = localStorage.getItem('hms_access_token') || ''
                openTokenReceiptPdf(bookedAppt.id, token)
              }}
              style={{
                flex: 1, background: '#34d399', color: '#0f172a',
                border: 'none', borderRadius: '8px', padding: '0.55rem 1rem',
                fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem'
              }}
            >
              <Printer size={16} /> Print Token Receipt
            </button>
            <button
              onClick={() => setBookedAppt(null)}
              style={{
                background: 'rgba(255,255,255,0.15)', color: '#fff',
                border: '1px solid rgba(255,255,255,0.3)', borderRadius: '8px',
                padding: '0.55rem 0.75rem', cursor: 'pointer'
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* BOOK APPOINTMENT MODAL */}
      {showBookModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 680 }}>
            <div className="modal-header">
              <h3 className="card-title">Book New OPD Appointment</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowBookModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleBookSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  {/* Patient Dropdown */}
                  <div className="form-group">
                    <label className="form-label">Select Patient *</label>
                    <select className="form-control" name="patient" required defaultValue="">
                      <option value="" disabled>-- Select Patient --</option>
                      {patientsData?.results?.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name} ({p.mrn}) — {p.phone}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Doctor Dropdown */}
                  <div className="form-group">
                    <label className="form-label">Select Attending Doctor *</label>
                    <select
                      className="form-control"
                      name="doctor"
                      required
                      value={selectedDoctorId}
                      onChange={(e) => {
                        const docId = e.target.value
                        setSelectedDoctorId(docId)
                        const doc = doctorsList.find(d => String(d.id) === String(docId))
                        if (doc) {
                          setFeeAmount(String(doc.consultation_fee || 500))
                        }
                      }}
                    >
                      <option value="" disabled>-- Select Doctor --</option>
                      {doctorsList.map((d) => (
                        <option key={d.id} value={d.id}>
                          Dr. {d.full_name} ({d.department_name || 'General'}) — PKR {d.consultation_fee || 0}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Appointment Date *</label>
                    <input
                      type="date"
                      className="form-control"
                      name="appointment_date"
                      defaultValue={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Time Slot *</label>
                    <select className="form-control" name="slot_time" required defaultValue="09:00:00">
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>{slot.substring(0, 5)}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Appointment Type</label>
                    <select className="form-control" name="appointment_type" defaultValue="opd">
                      <option value="opd">General OPD</option>
                      <option value="followup">Follow Up</option>
                      <option value="emergency">Emergency</option>
                      <option value="procedure">Procedure</option>
                      <option value="teleconsult">Tele Consultation</option>
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: '0.75rem' }}>
                  <label className="form-label">Chief Complaint / Primary Symptom *</label>
                  <textarea className="form-control" name="chief_complaint" rows={2} placeholder="e.g. Severe headache, persistent fever for 2 days..." required />
                </div>

                {/* ── FEE SECTION ── */}
                <div style={{
                  marginTop: '1rem', padding: '1rem', borderRadius: '10px',
                  background: 'linear-gradient(135deg, rgba(15,76,129,0.06) 0%, rgba(2,132,199,0.04) 100%)',
                  border: '1px solid rgba(15,76,129,0.15)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem', fontWeight: 700, color: '#0f4c81', fontSize: '0.88rem' }}>
                    <DollarSign size={16} /> Fee & Payment
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Consultation Fee (Rs.) *</label>
                      <input
                        id="book-fee-amount"
                        type="number"
                        className="form-control"
                        name="fee_amount"
                        min="0"
                        step="50"
                        value={feeAmount}
                        onChange={(e) => setFeeAmount(e.target.value)}
                        placeholder="e.g. 500"
                        required
                        style={{ fontWeight: 700 }}
                      />
                    </div>
                    <div className="form-group" style={{ margin: 0 }}>
                      <label className="form-label">Payment Method *</label>
                      <select id="book-payment-method" className="form-control" name="payment_method" defaultValue="cash">
                        <option value="cash">Cash</option>
                        <option value="card">Card / POS</option>
                        <option value="online">Online / Bank Transfer</option>
                        <option value="insurance">Insurance / TPL</option>
                        <option value="waived">Waived / Exempt</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowBookModal(false)}>Cancel</button>
                <button type="submit" id="btn-book-confirm" className="btn btn-primary" disabled={isBooking}
                  style={{ background: 'linear-gradient(135deg, #0f4c81, #0284c7)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  {isBooking ? 'Booking...' : <><Ticket size={16}/> Book & Generate Token</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT / RESCHEDULE APPOINTMENT MODAL */}
      {editingAppt && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 580 }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Edit3 size={20} color="#f59e0b" />
                <h3 className="card-title">Edit / Reschedule Appointment</h3>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditingAppt(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div style={{ padding: '0.65rem 1rem', background: 'var(--color-bg-primary)', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' }}>
                  <strong>Patient:</strong> {editingAppt.patient_name} (MRN: {editingAppt.patient_mrn}) • <strong>Doctor:</strong> Dr. {editingAppt.doctor_name}
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Appointment Date *</label>
                    <input
                      type="date"
                      className="form-control"
                      name="appointment_date"
                      defaultValue={editingAppt.appointment_date}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Time Slot *</label>
                    <select className="form-control" name="slot_time" defaultValue={editingAppt.slot_time} required>
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>{slot.substring(0, 5)}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Consultation Type</label>
                    <select className="form-control" name="appointment_type" defaultValue={editingAppt.appointment_type}>
                      <option value="opd">General OPD</option>
                      <option value="followup">Follow Up</option>
                      <option value="emergency">Emergency</option>
                      <option value="procedure">Procedure</option>
                      <option value="teleconsult">Tele Consultation</option>
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: '0.75rem' }}>
                  <label className="form-label">Chief Complaint / Notes</label>
                  <textarea
                    className="form-control"
                    name="chief_complaint"
                    rows={2}
                    defaultValue={editingAppt.chief_complaint || ''}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setEditingAppt(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isUpdating} style={{ background: '#f59e0b', borderColor: '#f59e0b' }}>
                  {isUpdating ? 'Saving...' : 'Save & Reschedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANCEL APPOINTMENT MODAL */}
      {cancellingAppt && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={22} color="var(--color-accent-danger)" />
                <h3 className="card-title" style={{ color: 'var(--color-accent-danger)' }}>Cancel Appointment</h3>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setCancellingAppt(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCancelConfirm}>
              <div className="modal-body">
                <p>Are you sure you want to cancel appointment for <strong>{cancellingAppt.patient_name}</strong> with <strong>Dr. {cancellingAppt.doctor_name}</strong>?</p>
                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label className="form-label">Reason for Cancellation</label>
                  <input className="form-control" name="cancellation_reason" placeholder="Patient unable to attend, scheduling conflict..." required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setCancellingAppt(null)}>Back</button>
                <button type="submit" className="btn btn-danger" disabled={isCancelling}>
                  {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
