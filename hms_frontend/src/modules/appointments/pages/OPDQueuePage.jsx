import { useState, useEffect } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import {
  useGetTodayQueueQuery,
  useCallNextTokenMutation,
  useCompleteAppointmentMutation
} from '../services/appointmentApi'
import { useGetDepartmentsQuery, useGetDoctorsQuery } from '../../staff/services/staffApi'
import OPDQueueWebSocket from '../../../services/websocketService'
import { useSelector } from 'react-redux'
import { selectAccessToken } from '../../auth/store/authSlice'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'
import {
  Ticket,
  Users,
  CheckCircle2,
  Clock,
  Play,
  Check,
  Building2,
  Stethoscope,
  Volume2,
  Printer
} from 'lucide-react'

export default function OPDQueuePage() {
  const [selectedDept, setSelectedDept] = useState('')
  const [selectedDoctor, setSelectedDoctor] = useState('')
  const token = useSelector(selectAccessToken)

  const { data: departments } = useGetDepartmentsQuery()
  const { data: doctors } = useGetDoctorsQuery()
  const departmentsList = Array.isArray(departments) ? departments : departments?.results || []
  const doctorsList = Array.isArray(doctors) ? doctors : doctors?.results || []

  const { data: queueData, isLoading, refetch } = useGetTodayQueueQuery({
    department: selectedDept || undefined,
    doctor: selectedDoctor || undefined
  })

  useEffect(() => {
    if (selectedDept && token) {
      OPDQueueWebSocket.connect(selectedDept, token, (event) => {
        if (event.type === 'token_update' || event.type === 'call_next') {
          toast.success(`Live Queue Update: Token #${event.token_number}`, { icon: '🔔' })
          refetch()
        }
      })
    }
    return () => {
      OPDQueueWebSocket.disconnect()
    }
  }, [selectedDept, token, refetch])

  const [callNextToken, { isLoading: isCalling }] = useCallNextTokenMutation()
  const [completeAppointment, { isLoading: isCompleting }] = useCompleteAppointmentMutation()

  const handlePrintPatientSlip = async (t) => {
    try {
      toast.loading('Generating OPD Patient Slip PDF...', { id: 'slip_print' })
      const res = await authFetch('/api/v1/reports/generate-pdf/', {
        method: 'POST',
        body: JSON.stringify({
          report_type: 'PATIENT_SLIP',
          report_data: {
            report_id: `SLIP-${t?.token_number || '101'}`,
            token_number: `TOKEN #${t?.token_number || '101'}`,
            patient_name: t?.patient_name || 'OPD Patient',
            department_room: 'OPD Clinic Room #4',
            assigned_doctor: 'Dr. Sarah Khan (Consultant Physician)',
            registration_fee: '1500 PKR (PAID)',
            visit_date: new Date().toLocaleString(),
            document_title: 'OPD PATIENT CONSULTATION SLIP'
          }
        })
      })
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('OPD Patient Slip PDF opened!', { id: 'slip_print' })
      } else {
        toast.error('Could not generate Patient Slip', { id: 'slip_print' })
      }
    } catch {
      toast.error('Network error generating Patient Slip', { id: 'slip_print' })
    }
  }

  const currentToken = queueData?.current_token
  const waitingTokens = queueData?.tokens?.filter(t => t.status === 'waiting') || []
  const completedTokens = queueData?.tokens?.filter(t => t.status === 'done') || []

  const handleCallNext = async () => {
    if (waitingTokens.length === 0) {
      toast.error('No waiting patients in queue!')
      return
    }
    const nextToken = waitingTokens[0]
    try {
      await callNextToken(nextToken.appointment.id || nextToken.id).unwrap()
      toast.success(`Token #${nextToken.token_number} called into consultation room!`, { icon: '🔔' })
      refetch()
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to call token')
    }
  }

  const handleCompleteCurrent = async () => {
    if (!currentToken) return
    try {
      await completeAppointment(currentToken.appointment.id || currentToken.id).unwrap()
      toast.success(`Token #${currentToken.token_number} completed!`)
      refetch()
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to complete token')
    }
  }

  return (
    <DashboardLayout title="Live OPD Queue Board">
      {/* Top Controls Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
            Live OPD Queue Board
          </h1>
          <p className="text-muted text-sm" style={{ margin: 0 }}>
            Today's Tokens ({queueData?.date || new Date().toISOString().split('T')[0]}) • 🟢 Live Sync
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <select
            className="form-control"
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            style={{ width: 180 }}
          >
            <option value="">All OPD Wards</option>
            {departmentsList.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <select
            className="form-control"
            value={selectedDoctor}
            onChange={(e) => setSelectedDoctor(e.target.value)}
            style={{ width: 180 }}
          >
            <option value="">All Doctors</option>
            {doctorsList.map((doc) => (
              <option key={doc.id} value={doc.id}>{doc.full_name || doc.user?.full_name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Display: Current Calling Banner */}
      <div className="card" style={{
        marginBottom: '1.5rem',
        background: 'var(--gradient-primary)',
        color: '#ffffff',
        padding: '2rem',
        borderRadius: 'var(--radius-xl)'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: 0.9, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <Volume2 size={20} /> CURRENTLY IN CONSULTATION ROOM
            </div>
            <div style={{ fontSize: '4.5rem', fontWeight: 900, lineHeight: 1, margin: '0.5rem 0' }}>
              {currentToken ? `TOKEN #${currentToken.token_number}` : '—'}
            </div>
            <div style={{ fontSize: '1.1rem', opacity: 0.95 }}>
              {currentToken ? `Department: ${currentToken.department_name}` : 'No patient currently inside consultation room'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1.0rem', flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary btn-lg"
              onClick={handleCallNext}
              disabled={isCalling || waitingTokens.length === 0}
              style={{ background: '#ffffff', color: 'var(--color-accent-primary)', fontWeight: 700, padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Play size={20} /> {isCalling ? 'Calling...' : 'Call Next Token'}
            </button>
            {currentToken && (
              <button
                className="btn btn-primary btn-lg"
                onClick={handleCompleteCurrent}
                disabled={isCompleting}
                style={{ background: '#22c55e', borderColor: '#22c55e', color: '#ffffff', fontWeight: 700, padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Check size={20} /> {isCompleting ? 'Completing...' : 'Mark Consultation Complete'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="text-muted text-xs">TOTAL ISSUED TODAY</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--color-accent-primary)', marginTop: '0.25rem' }}>
            {queueData?.total_tokens || 0}
          </div>
        </div>
        <div className="card">
          <div className="text-muted text-xs">WAITING IN QUEUE</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--color-accent-warning)', marginTop: '0.25rem' }}>
            {waitingTokens.length}
          </div>
        </div>
        <div className="card">
          <div className="text-muted text-xs">COMPLETED TODAY</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--color-accent-success)', marginTop: '0.25rem' }}>
            {completedTokens.length}
          </div>
        </div>
      </div>

      {/* Queue Lists Split */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {/* Waiting Tokens List */}
        <div className="card">
          <div className="card-header" style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={18} color="var(--color-accent-warning)" /> Waiting Tokens ({waitingTokens.length})
            </h3>
          </div>

          {isLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
          ) : waitingTokens.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              No waiting patients in OPD queue.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {waitingTokens.map((t) => (
                <div key={t.id} className="card" style={{ padding: '0.75rem 1rem', background: 'var(--color-bg-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span className="badge badge-royal" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                      TOKEN #{t.token_number}
                    </span>
                    <div className="text-xs text-muted" style={{ marginTop: '2px' }}>
                      Issued: {new Date(t.issued_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="badge badge-warning">Waiting</span>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handlePrintPatientSlip(t)}
                      style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                      title="Print OPD Slip PDF"
                    >
                      <Printer size={13} /> Print
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Completed Tokens List */}
        <div className="card">
          <div className="card-header" style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={18} color="var(--color-accent-success)" /> Completed Consultations ({completedTokens.length})
            </h3>
          </div>

          {completedTokens.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              No consultations completed yet today.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {completedTokens.map((t) => (
                <div key={t.id} className="card" style={{ padding: '0.75rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span className="badge badge-neutral" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                      TOKEN #{t.token_number}
                    </span>
                    <div className="text-xs text-muted" style={{ marginTop: '2px' }}>
                      Completed: {t.completed_at ? new Date(t.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Done'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="badge badge-success">Done</span>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handlePrintPatientSlip(t)}
                      style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                      title="Print OPD Slip PDF"
                    >
                      <Printer size={13} /> Print
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
