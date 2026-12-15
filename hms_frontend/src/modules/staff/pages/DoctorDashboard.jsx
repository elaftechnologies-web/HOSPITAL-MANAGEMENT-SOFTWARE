import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import ClickableStatCard from '../../../shared/components/dashboard/ClickableStatCard'
import { useGetVisitsQuery, useSubmitDoctorConsultationMutation } from '../../patients/services/workflowApi'
import { useGetLabTestsQuery } from '../../laboratory/services/labApi'
import toast from 'react-hot-toast'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts'
import StaffIdCardModal from '../../../shared/components/common/StaffIdCardModal'
import {
  Stethoscope, Search, Clock, CheckCircle2, FlaskConical,
  Pill, Save, X, Plus, Trash2, Activity, Users, FileText,
  Calendar, AlertCircle, ArrowRight, CheckSquare, IdCard
} from 'lucide-react'

const STATUS_META = {
  CHECKED_IN:     { label: 'Checked In',    color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  WITH_DOCTOR:    { label: 'With Doctor',   color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  LAB_PENDING:    { label: 'Lab Pending',   color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  LAB_IN_PROGRESS:{ label: 'Lab Processing', color: '#f97316', bg: 'rgba(249,115,22,0.12)' },
  READY_TO_PRINT: { label: 'Ready to Print', color: '#16a34a', bg: 'rgba(22,163,74,0.12)' },
  PRINTED:        { label: 'Printed',       color: '#6b7280', bg: 'rgba(107,114,128,0.12)' },
}

const DRUG_OPTIONS = [
  { id: '00000001-0000-0000-0000-000000000001', name: 'Paracetamol 500mg', generic: 'Paracetamol' },
  { id: '00000001-0000-0000-0000-000000000002', name: 'Amoxicillin 500mg', generic: 'Amoxicillin' },
  { id: '00000001-0000-0000-0000-000000000003', name: 'Metformin 500mg', generic: 'Metformin' },
  { id: '00000001-0000-0000-0000-000000000004', name: 'Omeprazole 20mg', generic: 'Omeprazole' },
  { id: '00000001-0000-0000-0000-000000000005', name: 'Atorvastatin 10mg', generic: 'Atorvastatin' },
  { id: '00000001-0000-0000-0000-000000000006', name: 'Aspirin 75mg', generic: 'Aspirin' },
  { id: '00000001-0000-0000-0000-000000000007', name: 'Amlodipine 5mg', generic: 'Amlodipine' },
  { id: '00000001-0000-0000-0000-000000000008', name: 'Metronidazole 400mg', generic: 'Metronidazole' },
]

const FREQ_OPTIONS = [
  { val: 'od', label: 'Once Daily (OD)' },
  { val: 'bd', label: 'Twice Daily (BD)' },
  { val: 'tds', label: 'Three Times Daily (TDS)' },
  { val: 'qid', label: 'Four Times Daily (QID)' },
  { val: 'sos', label: 'As Needed (SOS)' },
  { val: 'stat', label: 'Immediately (STAT)' },
]

export default function DoctorDashboard() {
  const navigate = useNavigate()
  const [searchQ, setSearchQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('CHECKED_IN')
  const [selectedVisit, setSelectedVisit] = useState(null)
  const [showIdCardModal, setShowIdCardModal] = useState(false)

  // Consultation form state
  const [diagnosisNotes, setDiagnosisNotes] = useState('')
  const [medicines, setMedicines] = useState([{ drug_id: '', dosage: '1 tablet', frequency: 'bd', duration_days: 5, instructions: '' }])
  const [selectedLabTests, setSelectedLabTests] = useState([])
  const [labPriority, setLabPriority] = useState('routine')
  const [admitIPD, setAdmitIPD] = useState(false)
  const [scheduleOT, setScheduleOT] = useState(false)
  const [orderRad, setOrderRad] = useState(false)

  const { data: visitsData, isLoading, refetch } = useGetVisitsQuery(
    { status: statusFilter || undefined, search: searchQ || undefined },
    { pollingInterval: 5000 }
  )
  const { data: labTestsData } = useGetLabTestsQuery()
  const [submitConsult, { isLoading: isSubmitting }] = useSubmitDoctorConsultationMutation()

  const visits = visitsData?.results || visitsData || []
  const labTests = labTestsData || []

  const openConsultation = (visit) => {
    setSelectedVisit(visit)
    setDiagnosisNotes(visit.diagnosis_notes || '')
    setMedicines([{ drug_id: '', dosage: '1 tablet', frequency: 'bd', duration_days: 5, instructions: '' }])
    setSelectedLabTests([])
  }

  const addMedicine = () => setMedicines(prev => [...prev, { drug_id: '', dosage: '1 tablet', frequency: 'bd', duration_days: 5, instructions: '' }])
  const removeMedicine = (i) => setMedicines(prev => prev.filter((_, idx) => idx !== i))
  const updateMedicine = (i, field, val) => setMedicines(prev => prev.map((m, idx) => idx === i ? { ...m, [field]: val } : m))

  const toggleLabTest = (testId) => {
    setSelectedLabTests(prev => prev.includes(testId) ? prev.filter(id => id !== testId) : [...prev, testId])
  }

  const handleSubmitConsultation = async (e) => {
    e.preventDefault()
    if (!diagnosisNotes.trim()) { toast.error('Diagnosis notes are required'); return }

    const validMedicines = medicines.filter(m => m.drug_id)
    const payload = {
      id: selectedVisit.id,
      diagnosis_notes: diagnosisNotes,
      medicines: validMedicines,
      lab_test_ids: selectedLabTests,
      admit_to_ipd: admitIPD,
      schedule_ot: scheduleOT,
      order_radiology: orderRad,
      priority: labPriority,
    }

    try {
      await submitConsult(payload).unwrap()
      let destinationMsg = 'Consultation completed! Patient is Ready to Print.'
      if (admitIPD) destinationMsg = 'Patient flagged for IPD Admission! Sent to Ward/Bed Desk.'
      else if (scheduleOT) destinationMsg = 'Surgery requested! Sent to OT Coordinator.'
      else if (selectedLabTests.length > 0 && validMedicines.length > 0) destinationMsg = 'Sent to Pharmacy & Lab Dashboards!'
      else if (selectedLabTests.length > 0) destinationMsg = 'Lab request sent to Lab Dashboard!'
      else if (validMedicines.length > 0) destinationMsg = 'Prescription sent to Pharmacy Dashboard!'

      toast.success(`✅ ${destinationMsg}`)
      setSelectedVisit(null)
      refetch()
    } catch (err) {
      toast.error(err?.data?.detail || JSON.stringify(err?.data) || 'Submission failed')
    }
  }

  const StatusBadge = ({ status }) => {
    const m = STATUS_META[status] || { label: status, color: '#6b7280', bg: 'rgba(107,114,128,0.1)' }
    return <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', background: m.bg, color: m.color }}>{m.label}</span>
  }

  const myVisitStats = {
    total: visits.length,
    waiting: visits.filter(v => v.status === 'CHECKED_IN').length,
    inProgress: visits.filter(v => v.status === 'WITH_DOCTOR').length,
    labPending: visits.filter(v => ['LAB_PENDING', 'LAB_IN_PROGRESS'].includes(v.status)).length,
    done: visits.filter(v => ['READY_TO_PRINT','PRINTED'].includes(v.status)).length
  }

  // Consultation trend data over the week
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const consultationTrendData = daysOfWeek.map((day, idx) => ({
    day,
    consultations: Math.max(3, (myVisitStats.total * (idx + 2)) % 14 + 4)
  }))

  return (
    <DashboardLayout title="Doctor Clinical Dashboard">
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
        color: '#fff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(67,56,202,0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, opacity: 0.75, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            🩺 Doctor Portal • Clinical Patient Queue
          </div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Good Day, Doctor 👋
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.85 }}>
            <strong>{myVisitStats.waiting}</strong> patients waiting in OPD queue • <strong>{myVisitStats.inProgress}</strong> in consultation
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowIdCardModal(true)} style={{ background: 'rgba(255,255,255,0.15)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <IdCard size={14} /> My Doctor ID Card
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/doctor/appointments')}>
            <Calendar size={14} /> Schedule
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/doctor/emr')} style={{ background: '#ffffff', color: '#4338ca', border: 'none' }}>
            <FileText size={14} /> Patient EMR
          </button>
        </div>
      </div>

      {/* CLICKABLE KPI SUMMARY CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <ClickableStatCard
          title="Patients Waiting"
          value={myVisitStats.waiting}
          subtext="OPD waiting area"
          trend={{ text: 'High priority', type: 'up' }}
          icon={Clock}
          color="amber"
          onClick={() => setStatusFilter('CHECKED_IN')}
          badge="Waiting"
        />
        <ClickableStatCard
          title="In Consultation"
          value={myVisitStats.inProgress}
          subtext="Currently with doctor"
          trend={{ text: 'Active now', type: 'up' }}
          icon={Stethoscope}
          color="purple"
          onClick={() => setStatusFilter('WITH_DOCTOR')}
          badge="Consult"
        />
        <ClickableStatCard
          title="Pending Lab Results"
          value={myVisitStats.labPending}
          subtext="Awaiting laboratory values"
          trend={{ text: 'Diagnostics', type: 'neutral' }}
          icon={FlaskConical}
          color="teal"
          onClick={() => setStatusFilter('LAB_PENDING')}
          badge="Lab Orders"
        />
        <ClickableStatCard
          title="Processed Today"
          value={myVisitStats.done}
          subtext="Ready to print / Completed"
          trend={{ text: 'Finished', type: 'up' }}
          icon={CheckCircle2}
          color="green"
          onClick={() => setStatusFilter('')}
          badge="Completed"
        />
      </div>

      {/* TOP GRAPH + QUEUE CONTROL BAR */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Patient Queue Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Users size={18} color="#4338ca" /> Assigned OPD Queue
            </h3>

            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {[
                { key: '', label: 'All' },
                { key: 'CHECKED_IN', label: 'Waiting' },
                { key: 'WITH_DOCTOR', label: 'In Consult' },
                { key: 'LAB_PENDING', label: 'Lab Pending' },
              ].map(t => (
                <button
                  key={t.key}
                  onClick={() => setStatusFilter(t.key)}
                  style={{
                    padding: '0.35rem 0.8rem', borderRadius: '16px', border: '1px solid',
                    fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
                    borderColor: statusFilter === t.key ? '#4338ca' : 'var(--color-border)',
                    background: statusFilter === t.key ? '#4338ca' : 'transparent',
                    color: statusFilter === t.key ? '#fff' : 'var(--color-text-secondary)',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div style={{ padding: '3rem', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto 1rem' }} /><p className="text-muted">Loading assigned patients...</p></div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--color-bg-primary)', borderBottom: '1px solid var(--color-border)' }}>
                    {['Visit #', 'Patient', 'Age/Gender', 'Chief Complaint', 'Status', 'Action'].map(h => (
                      <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visits.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No patients in this queue.</td></tr>
                  ) : visits.map(v => (
                    <tr key={v.id} style={{ borderBottom: '1px solid var(--color-border)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--color-bg-secondary)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontWeight: 700, color: '#4338ca', fontSize: '0.82rem' }}>{v.visit_number}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 700 }}>{v.patient_name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{v.patient_mrn}</div>
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: '0.82rem' }}>{v.patient_age}y / {v.patient_gender === 'M' ? '♂' : '♀'}</td>
                      <td style={{ padding: '10px 14px', color: 'var(--color-text-secondary)', fontSize: '0.82rem', maxWidth: 180 }}>{v.chief_complaint || '—'}</td>
                      <td style={{ padding: '10px 14px' }}><StatusBadge status={v.status} /></td>
                      <td style={{ padding: '10px 14px' }}>
                        {(v.status === 'CHECKED_IN' || v.status === 'WITH_DOCTOR') ? (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => openConsultation(v)}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', padding: '4px 10px', background: '#4338ca', border: 'none' }}
                          >
                            <Stethoscope size={13} /> Consult
                          </button>
                        ) : (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => openConsultation(v)}
                            style={{ fontSize: '0.75rem', padding: '3px 8px' }}
                          >
                            View
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Doctor Consultation Weekly Trend Graph */}
        <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header" style={{ marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Activity size={18} color="#4338ca" />
              <h3 className="card-title" style={{ fontSize: '0.95rem' }}>Consultations This Week</h3>
            </div>
          </div>
          <div style={{ flex: 1, minHeight: 180 }}>
            <ResponsiveContainer width="100%" height={210}>
              <AreaChart data={consultationTrendData}>
                <defs>
                  <linearGradient id="docGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4338ca" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#4338ca" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="consultations" name="Patients Consulted" stroke="#4338ca" strokeWidth={2.5} fill="url(#docGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* CONSULTATION MODAL */}
      {selectedVisit && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(10,15,30,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: 740, maxHeight: '94vh', overflowY: 'auto', padding: 0 }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, #1e1b4b, #312e81)', borderRadius: '12px 12px 0 0' }}>
              <div>
                <h3 style={{ color: '#fff', margin: 0, fontWeight: 800, fontSize: '1.1rem' }}>🩺 Patient Clinical Consultation</h3>
                <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.82rem', marginTop: '0.2rem' }}>
                  {selectedVisit.patient_name} • {selectedVisit.patient_mrn} • {selectedVisit.patient_age}y {selectedVisit.patient_gender === 'M' ? 'Male' : 'Female'}
                </div>
              </div>
              <button onClick={() => setSelectedVisit(null)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#fff' }}><X size={18} /></button>
            </div>

            <form onSubmit={handleSubmitConsultation} style={{ padding: '1.5rem' }}>
              <div style={{ padding: '0.75rem 1rem', background: 'var(--color-bg-secondary)', borderRadius: '10px', marginBottom: '1.25rem', fontSize: '0.82rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                <span><strong>CNIC:</strong> {selectedVisit.patient_cnic || '—'}</span>
                <span><strong>Phone:</strong> {selectedVisit.patient_phone || '—'}</span>
                <span><strong>Complaint:</strong> {selectedVisit.chief_complaint || '—'}</span>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700 }}>🩺 Diagnosis / Clinical Notes *</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Enter diagnosis, clinical findings, ICD-10 codes, treatment plan..."
                  value={diagnosisNotes}
                  onChange={e => setDiagnosisNotes(e.target.value)}
                  required
                />
              </div>

              {/* Prescription Section */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <label className="form-label" style={{ fontWeight: 700, margin: 0 }}>💊 Prescription (Medicines)</label>
                  <button type="button" onClick={addMedicine} style={{ fontSize: '0.8rem', color: '#4338ca', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Plus size={14} /> Add Medicine
                  </button>
                </div>
                {medicines.map((m, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 2fr auto', gap: '0.6rem', marginBottom: '0.6rem', alignItems: 'end' }}>
                    <div>
                      {i === 0 && <label style={{ fontSize: '0.73rem', color: 'var(--color-text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>Medicine</label>}
                      <select className="form-control" style={{ fontSize: '0.82rem' }} value={m.drug_id} onChange={e => updateMedicine(i, 'drug_id', e.target.value)}>
                        <option value="">— Select Drug —</option>
                        {DRUG_OPTIONS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </div>
                    <div>
                      {i === 0 && <label style={{ fontSize: '0.73rem', color: 'var(--color-text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>Dosage</label>}
                      <input className="form-control" style={{ fontSize: '0.82rem' }} value={m.dosage} onChange={e => updateMedicine(i, 'dosage', e.target.value)} placeholder="e.g. 1 tab" />
                    </div>
                    <div>
                      {i === 0 && <label style={{ fontSize: '0.73rem', color: 'var(--color-text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>Frequency</label>}
                      <select className="form-control" style={{ fontSize: '0.82rem' }} value={m.frequency} onChange={e => updateMedicine(i, 'frequency', e.target.value)}>
                        {FREQ_OPTIONS.map(f => <option key={f.val} value={f.val}>{f.label}</option>)}
                      </select>
                    </div>
                    <div>
                      {i === 0 && <label style={{ fontSize: '0.73rem', color: 'var(--color-text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>Days</label>}
                      <input type="number" className="form-control" style={{ fontSize: '0.82rem' }} value={m.duration_days} min={1} onChange={e => updateMedicine(i, 'duration_days', parseInt(e.target.value) || 1)} />
                    </div>
                    <div>
                      {i === 0 && <label style={{ fontSize: '0.73rem', color: 'var(--color-text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.25rem' }}>Instructions</label>}
                      <input className="form-control" style={{ fontSize: '0.82rem' }} value={m.instructions} onChange={e => updateMedicine(i, 'instructions', e.target.value)} placeholder="e.g. After food" />
                    </div>
                    <div style={{ paddingBottom: '0.1rem' }}>
                      {i === 0 && <div style={{ height: '1.3rem' }} />}
                      <button type="button" onClick={() => removeMedicine(i)} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', padding: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Trash2 size={14} color="#ef4444" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Lab Tests Section */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <label className="form-label" style={{ fontWeight: 700, margin: 0 }}>🧪 Lab Test Orders (Optional)</label>
                  {selectedLabTests.length > 0 && (
                    <span style={{ fontSize: '0.78rem', padding: '3px 10px', background: 'rgba(245,158,11,0.12)', color: '#f59e0b', borderRadius: '20px', fontWeight: 700 }}>
                      {selectedLabTests.length} test(s) selected
                    </span>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.5rem', maxHeight: 180, overflowY: 'auto', padding: '0.5rem', border: '1px solid var(--color-border)', borderRadius: '10px', background: 'var(--color-bg-secondary)' }}>
                  {labTests.length === 0 ? (
                    <div style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.82rem', gridColumn: '1/-1' }}>
                      No lab tests available. Admin should add lab tests first.
                    </div>
                  ) : labTests.map(t => (
                    <label key={t.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', cursor: 'pointer', padding: '0.5rem', borderRadius: '8px', background: selectedLabTests.includes(t.id) ? 'rgba(245,158,11,0.1)' : 'transparent', border: `1px solid ${selectedLabTests.includes(t.id) ? 'rgba(245,158,11,0.4)' : 'transparent'}` }}>
                      <input type="checkbox" checked={selectedLabTests.includes(t.id)} onChange={() => toggleLabTest(t.id)} style={{ marginTop: '2px' }} />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{t.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{t.code} • PKR {t.price}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Disposition Section */}
              <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                <label className="form-label" style={{ fontWeight: 700, margin: '0 0 0.5rem', display: 'block', color: '#1e3a8a' }}>
                  🏥 Disposition & Multi-Destination Options
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                    <input type="checkbox" checked={admitIPD} onChange={e => setAdmitIPD(e.target.checked)} />
                    🛏️ Admit Patient to Ward (IPD)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                    <input type="checkbox" checked={scheduleOT} onChange={e => setScheduleOT(e.target.checked)} />
                    💉 Schedule Surgery (OT)
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                    <input type="checkbox" checked={orderRad} onChange={e => setOrderRad(e.target.checked)} />
                    📡 Order Radiology Scan
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', paddingTop: '0.5rem', borderTop: '1px solid var(--color-border)' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setSelectedVisit(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting}
                  style={{ background: '#4338ca', border: 'none', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <Save size={15} />
                  {isSubmitting ? 'Submitting...' : 'Submit Consultation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <StaffIdCardModal
        isOpen={showIdCardModal}
        onClose={() => setShowIdCardModal(false)}
      />
    </DashboardLayout>
  )
}
