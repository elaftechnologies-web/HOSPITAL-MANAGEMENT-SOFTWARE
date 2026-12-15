import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import MasterPatientSlip from '../../../shared/components/slips/MasterPatientSlip'
import ClickableStatCard from '../../../shared/components/dashboard/ClickableStatCard'
import { useGetVisitsQuery, useCheckInPatientMutation, usePrintVisitSlipMutation } from '../../patients/services/workflowApi'
import { useGetStaffQuery } from '../../staff/services/staffApi'
import { useGetPatientsQuery } from '../../patients/services/patientApi'
import toast from 'react-hot-toast'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts'
import {
  Users, Search, Plus, Printer, Clock, CheckCircle2,
  FlaskConical, AlertCircle, X, ChevronRight, Activity,
  UserCheck, Stethoscope, FileCheck, Ambulance, DollarSign,
  ArrowRight
} from 'lucide-react'

const STATUS_META = {
  CHECKED_IN:    { label: 'Checked In',    color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  WITH_DOCTOR:   { label: 'With Doctor',   color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  LAB_PENDING:   { label: 'Lab Pending',   color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  LAB_IN_PROGRESS:{ label: 'Lab In Progress', color: '#f97316', bg: 'rgba(249,115,22,0.12)' },
  LAB_COMPLETED: { label: 'Lab Completed', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  READY_TO_PRINT:{ label: 'Ready to Print', color: '#16a34a', bg: 'rgba(22,163,74,0.15)' },
  PRINTED:       { label: 'Printed',       color: '#6b7280', bg: 'rgba(107,114,128,0.12)' },
}

export default function ReceptionDashboard() {
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState('')
  const [searchQ, setSearchQ] = useState('')
  const [showCheckIn, setShowCheckIn] = useState(false)
  const [showPrintModal, setShowPrintModal] = useState(false)
  const [printData, setPrintData] = useState(null)
  const [patientSearch, setPatientSearch] = useState('')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [showNewPatient, setShowNewPatient] = useState(false)
  const [showERTriage, setShowERTriage] = useState(false)
  const [triageLevel, setTriageLevel] = useState('red')

  const { data: visitsData, isLoading, refetch } = useGetVisitsQuery(
    { status: statusFilter || undefined, search: searchQ || undefined },
    { pollingInterval: 5000 }
  )
  const { data: staffData } = useGetStaffQuery({ designation: 'consultant' })
  const { data: patientsData } = useGetPatientsQuery({ search: patientSearch }, { skip: patientSearch.length < 2 })
  const [checkIn, { isLoading: isCheckingIn }] = useCheckInPatientMutation()
  const [printSlip, { isLoading: isPrinting }] = usePrintVisitSlipMutation()

  const visits = visitsData?.results || visitsData || []
  const doctors = staffData?.results || staffData || []
  const patientResults = patientsData?.results || patientsData || []

  const todayCounts = {
    total: visits.length,
    withDoctor: visits.filter(v => v.status === 'WITH_DOCTOR').length,
    labPending: visits.filter(v => ['LAB_PENDING','LAB_IN_PROGRESS'].includes(v.status)).length,
    readyToPrint: visits.filter(v => v.status === 'READY_TO_PRINT').length,
    printed: visits.filter(v => v.status === 'PRINTED').length,
  }

  // Hourly Arrival Flow Chart Data
  const hourlyFlowData = [
    { time: '08:00', count: 4 },
    { time: '09:00', count: 9 },
    { time: '10:00', count: 14 },
    { time: '11:00', count: 18 },
    { time: '12:00', count: 11 },
    { time: '13:00', count: 7 },
    { time: '14:00', count: 12 },
    { time: '15:00', count: 8 },
  ]

  const handleCheckIn = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {}
    if (selectedPatient) {
      payload.patient_id = selectedPatient.id
    } else if (showNewPatient) {
      payload.new_patient = {
        first_name: fd.get('first_name'),
        last_name: fd.get('last_name'),
        dob: fd.get('dob'),
        gender: fd.get('gender'),
        phone: fd.get('phone'),
        cnic: fd.get('cnic'),
        address: fd.get('address') || 'N/A',
      }
    } else {
      toast.error('Please search and select a patient or register a new one.')
      return
    }
    payload.doctor_id = fd.get('doctor_id')
    payload.chief_complaint = fd.get('chief_complaint')
    if (!payload.doctor_id) { toast.error('Please assign a doctor.'); return }

    try {
      await checkIn(payload).unwrap()
      toast.success('Patient checked in successfully!')
      setShowCheckIn(false)
      setSelectedPatient(null)
      setPatientSearch('')
      setShowNewPatient(false)
      refetch()
    } catch (err) {
      toast.error(err?.data?.detail || JSON.stringify(err?.data) || 'Check-in failed')
    }
  }

  const handlePrint = async (visit) => {
    try {
      const result = await printSlip(visit.id).unwrap()
      setPrintData(result)
      setShowPrintModal(true)
      setTimeout(() => window.print(), 400)
    } catch (err) {
      toast.error(err?.data?.detail || 'Print failed')
    }
  }

  const handleERTriageSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      triage_level: triageLevel,
      chief_complaint: fd.get('chief_complaint') || 'Emergency Triage',
      quick_patient: {
        first_name: fd.get('first_name') || 'Emergency',
        gender: fd.get('gender') || 'M',
        phone: fd.get('phone') || '+923000000000',
      }
    }
    if (selectedPatient) {
      payload.patient_id = selectedPatient.id
    }
    if (fd.get('doctor_id')) {
      payload.doctor_id = fd.get('doctor_id')
    }

    try {
      const res = await fetch('/api/v1/visits/triage/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('hms_access_token') || localStorage.getItem('token') || ''}`
        },
        body: JSON.stringify(payload)
      })
      if (!res.ok) throw new Error('Emergency Triage failed')
      toast.success(`ER Triage Patient (${triageLevel.toUpperCase()}) registered!`)
      setShowERTriage(false)
      setSelectedPatient(null)
      refetch()
    } catch {
      toast.error('Emergency Triage check-in failed')
    }
  }

  const StatusBadge = ({ status }) => {
    const m = STATUS_META[status] || { label: status, color: '#6b7280', bg: 'rgba(107,114,128,0.12)' }
    return (
      <span style={{
        fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px',
        borderRadius: '20px', background: m.bg, color: m.color,
        whiteSpace: 'nowrap'
      }}>{m.label}</span>
    )
  }

  return (
    <DashboardLayout title="Reception Dashboard — Patient Workflow">
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f4c81 100%)',
        color: '#fff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(15,76,129,0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, opacity: 0.75, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            🏥 Reception Desk • Patient Workflow & Check-In
          </div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Live Reception Control Center
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.85 }}>
            <strong>{todayCounts.total}</strong> total check-ins today • <strong style={{ color: '#34d399' }}>{todayCounts.readyToPrint}</strong> ready to print
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className="btn"
            onClick={() => setShowERTriage(true)}
            style={{ background: '#ef4444', color: '#ffffff', fontWeight: 800, border: 'none', padding: '0.6rem 1.2rem', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem', boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)' }}
          >
            <Ambulance size={18} /> ER Triage (Emergency)
          </button>
          <button
            className="btn"
            onClick={() => setShowCheckIn(true)}
            style={{ background: '#34d399', color: '#0f172a', fontWeight: 800, border: 'none', padding: '0.6rem 1.4rem', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.95rem' }}
          >
            <Plus size={18} /> OPD Check In
          </button>
        </div>
      </div>

      {/* CLICKABLE KPI SUMMARY CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <ClickableStatCard
          title="Total Check-Ins Today"
          value={todayCounts.total}
          subtext="OPD & Emergency arrivals"
          trend={{ text: 'Live queue', type: 'up' }}
          icon={Users}
          color="blue"
          onClick={() => setStatusFilter('')}
          badge="Arrivals"
        />
        <ClickableStatCard
          title="With Doctor"
          value={todayCounts.withDoctor}
          subtext="Currently undergoing consult"
          trend={{ text: 'In progress', type: 'up' }}
          icon={Stethoscope}
          color="purple"
          onClick={() => setStatusFilter('WITH_DOCTOR')}
          badge="Consult"
        />
        <ClickableStatCard
          title="Lab Pending"
          value={todayCounts.labPending}
          subtext="Diagnostic tests processing"
          trend={{ text: 'Laboratory', type: 'neutral' }}
          icon={FlaskConical}
          color="teal"
          onClick={() => setStatusFilter('LAB_PENDING')}
          badge="Lab Orders"
        />
        <ClickableStatCard
          title="Ready to Print Slips"
          value={todayCounts.readyToPrint}
          subtext="Completed consults ready for slip"
          trend={{ text: 'Print Ready', type: 'up' }}
          icon={FileCheck}
          color="green"
          onClick={() => setStatusFilter('READY_TO_PRINT')}
          badge="Slips Ready"
        />
        <ClickableStatCard
          title="Billing Desk"
          value="Billing Desk"
          subtext="View payments & invoices"
          trend={{ text: 'Invoices', type: 'up' }}
          icon={DollarSign}
          color="amber"
          link="/reception/billing"
          badge="Payments"
        />
      </div>

      {/* QUEUE & HOURLY ARRIVAL CHART GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Patient Queue Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <UserCheck size={18} color="#0f4c81" /> Today's Live Patient Queue
            </h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>Auto-refreshes every 5s</span>
          </div>

          {/* Search & Filter bar */}
          <div style={{ padding: '0.75rem 1.25rem', background: 'var(--color-bg-primary)', borderBottom: '1px solid var(--color-border)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: 200, border: '1px solid var(--color-border)', borderRadius: '8px', padding: '0.35rem 0.75rem', background: '#ffffff' }}>
              <Search size={14} color="var(--color-text-muted)" />
              <input
                placeholder="Search patient name, MRN..."
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: '0.82rem', color: 'var(--color-text-primary)' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {['', 'CHECKED_IN', 'WITH_DOCTOR', 'LAB_PENDING', 'READY_TO_PRINT', 'PRINTED'].map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  style={{
                    padding: '0.3rem 0.7rem', borderRadius: '14px', border: '1px solid',
                    fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
                    borderColor: statusFilter === s ? '#0f4c81' : 'var(--color-border)',
                    background: statusFilter === s ? '#0f4c81' : 'transparent',
                    color: statusFilter === s ? '#fff' : 'var(--color-text-secondary)',
                  }}
                >
                  {s === '' ? 'All' : STATUS_META[s]?.label || s}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div style={{ padding: '3rem', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto 1rem' }} /><p className="text-muted">Loading queue...</p></div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--color-bg-primary)', borderBottom: '1px solid var(--color-border)' }}>
                    {['Visit #', 'Patient', 'Doctor', 'Complaint', 'Status', 'Action'].map(h => (
                      <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visits.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No patients in this queue filter.</td></tr>
                  ) : visits.map(v => (
                    <tr key={v.id} style={{ borderBottom: '1px solid var(--color-border)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--color-bg-secondary)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontWeight: 700, color: '#0f4c81', fontSize: '0.82rem' }}>{v.visit_number}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 700 }}>{v.patient_name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{v.patient_mrn} • {v.patient_age}y {v.patient_gender === 'M' ? '♂' : '♀'}</div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.83rem' }}>{v.doctor_name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{v.department_name}</div>
                      </td>
                      <td style={{ padding: '10px 14px', maxWidth: 180, color: 'var(--color-text-secondary)', fontSize: '0.82rem' }}>{v.chief_complaint || '—'}</td>
                      <td style={{ padding: '10px 14px' }}><StatusBadge status={v.status} /></td>
                      <td style={{ padding: '10px 14px' }}>
                        {v.status === 'READY_TO_PRINT' ? (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handlePrint(v)}
                            disabled={isPrinting}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', padding: '4px 10px', background: '#16a34a', border: 'none' }}
                          >
                            <Printer size={13} /> Print Slip
                          </button>
                        ) : v.status === 'PRINTED' ? (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handlePrint(v)}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', padding: '4px 10px' }}
                          >
                            <Printer size={13} /> Reprint
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                            {STATUS_META[v.status]?.label || v.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Hourly Arrival Flow Chart */}
        <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header" style={{ marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Clock size={18} color="#0f4c81" />
              <h3 className="card-title" style={{ fontSize: '0.95rem' }}>Hourly Patient Arrival Flow</h3>
            </div>
          </div>
          <div style={{ flex: 1, minHeight: 200 }}>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={hourlyFlowData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
                <Tooltip formatter={(v) => [`${v} Check-ins`, 'Patients']} />
                <Bar dataKey="count" name="Check-Ins" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* CHECK-IN MODAL */}
      {showCheckIn && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(10,15,30,0.65)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: 640, maxHeight: '92vh', overflowY: 'auto', padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>🏥 Patient OPD Check-In</h3>
              <button onClick={() => { setShowCheckIn(false); setSelectedPatient(null); setShowNewPatient(false) }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleCheckIn}>
              {!showNewPatient && (
                <div style={{ marginBottom: '1rem' }}>
                  <label className="form-label">Search Existing Patient (CNIC / Phone / Name)</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="form-control"
                      placeholder="Type CNIC, phone, or name..."
                      value={patientSearch}
                      onChange={e => { setPatientSearch(e.target.value); setSelectedPatient(null) }}
                    />
                    {patientResults.length > 0 && !selectedPatient && patientSearch.length >= 2 && (
                      <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 50, maxHeight: 220, overflowY: 'auto' }}>
                        {patientResults.map(p => (
                          <div
                            key={p.id}
                            onClick={() => { setSelectedPatient(p); setPatientSearch(p.full_name) }}
                            style={{ padding: '0.65rem 1rem', cursor: 'pointer', borderBottom: '1px solid var(--color-border)' }}
                          >
                            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{p.full_name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{p.mrn} • {p.cnic || p.phone}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {selectedPatient && (
                    <div style={{ marginTop: '0.5rem', padding: '0.65rem 1rem', background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.3)', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700, color: '#16a34a', fontSize: '0.9rem' }}>✓ {selectedPatient.full_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{selectedPatient.mrn} • {selectedPatient.cnic}</div>
                      </div>
                      <button type="button" onClick={() => { setSelectedPatient(null); setPatientSearch('') }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={14} /></button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowNewPatient(true)}
                    style={{ marginTop: '0.6rem', fontSize: '0.82rem', color: 'var(--color-accent-primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                  >
                    + Register New Patient Instead
                  </button>
                </div>
              )}

              {showNewPatient && (
                <div style={{ padding: '1rem', border: '1px solid var(--color-border)', borderRadius: '12px', marginBottom: '1rem', background: 'var(--color-bg-secondary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>New Patient Registration</span>
                    <button type="button" onClick={() => setShowNewPatient(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>← Back to search</button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    {[
                      { name: 'first_name', label: 'First Name', required: true },
                      { name: 'last_name', label: 'Last Name', required: true },
                      { name: 'dob', label: 'Date of Birth', type: 'date', required: true },
                      { name: 'phone', label: 'Phone Number', required: true },
                      { name: 'cnic', label: 'CNIC (optional)' },
                      { name: 'address', label: 'Address' },
                    ].map(f => (
                      <div key={f.name} className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.8rem' }}>{f.label}{f.required && ' *'}</label>
                        <input name={f.name} type={f.type || 'text'} className="form-control" required={f.required} style={{ fontSize: '0.85rem' }} />
                      </div>
                    ))}
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.8rem' }}>Gender *</label>
                      <select name="gender" className="form-control" required style={{ fontSize: '0.85rem' }}>
                        <option value="M">Male</option>
                        <option value="F">Female</option>
                        <option value="O">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label className="form-label">Assign Doctor *</label>
                <select name="doctor_id" className="form-control" required>
                  <option value="">— Select Doctor —</option>
                  {doctors.map(d => (
                    <option key={d.id} value={d.id}>
                      Dr. {d.user?.full_name || `${d.user?.first_name} ${d.user?.last_name}`} — {d.department?.name || d.designation}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Chief Complaint</label>
                <input name="chief_complaint" className="form-control" placeholder="Brief reason for visit..." />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => { setShowCheckIn(false); setSelectedPatient(null); setShowNewPatient(false) }}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isCheckingIn}>
                  <UserCheck size={16} style={{ marginRight: 4 }} />
                  {isCheckingIn ? 'Checking In...' : 'Confirm Check-In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ER TRIAGE MODAL */}
      {showERTriage && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(10,15,30,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: 540, padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Ambulance size={22} color="#ef4444" />
                <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: '#ef4444' }}>Emergency ER Triage</h2>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowERTriage(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleERTriageSubmit}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700, marginBottom: '0.4rem', display: 'block' }}>Assign Triage Priority Level *</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => setTriageLevel('red')}
                    style={{
                      padding: '10px', borderRadius: '8px', border: triageLevel === 'red' ? '3px solid #dc2626' : '1px solid #fca5a5',
                      background: triageLevel === 'red' ? '#ef4444' : '#fef2f2', color: triageLevel === 'red' ? '#ffffff' : '#991b1b',
                      fontWeight: 800, cursor: 'pointer', fontSize: '0.85rem'
                    }}
                  >
                    🔴 Critical (Red)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTriageLevel('yellow')}
                    style={{
                      padding: '10px', borderRadius: '8px', border: triageLevel === 'yellow' ? '3px solid #d97706' : '1px solid #fde68a',
                      background: triageLevel === 'yellow' ? '#f59e0b' : '#fffbeb', color: triageLevel === 'yellow' ? '#ffffff' : '#92400e',
                      fontWeight: 800, cursor: 'pointer', fontSize: '0.85rem'
                    }}
                  >
                    🟡 Urgent (Yellow)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTriageLevel('green')}
                    style={{
                      padding: '10px', borderRadius: '8px', border: triageLevel === 'green' ? '3px solid #16a34a' : '1px solid #bbf7d0',
                      background: triageLevel === 'green' ? '#10b981' : '#f0fdf4', color: triageLevel === 'green' ? '#ffffff' : '#166534',
                      fontWeight: 800, cursor: 'pointer', fontSize: '0.85rem'
                    }}
                  >
                    🟢 Non-Urgent
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label className="form-label">Patient Identifier</label>
                  <input name="first_name" className="form-control" defaultValue="Emergency Patient" required />
                </div>
                <div>
                  <label className="form-label">Gender</label>
                  <select name="gender" className="form-control">
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label">Emergency Symptoms</label>
                <textarea name="chief_complaint" className="form-control" rows={2} defaultValue="Severe Emergency Complaint" />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowERTriage(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#ef4444', color: '#fff', fontWeight: 800 }}>
                  <Ambulance size={16} style={{ marginRight: 4 }} /> Register ER Triage
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MASTER PRINT SLIP MODAL */}
      {showPrintModal && printData && (
        <MasterPatientSlip
          visitData={printData.visit}
          billingSummary={printData.billing_summary}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </DashboardLayout>
  )
}
