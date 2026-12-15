import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import SearchBar from '../../../shared/components/common/SearchBar'
import { Ambulance, Activity, UserCheck, AlertCircle, Plus, Search, Filter, Clock, ShieldAlert, HeartPulse } from 'lucide-react'
import toast from 'react-hot-toast'

export default function EmergencyDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [triageFilter, setTriageFilter] = useState('ALL')
  const [showNewERModal, setShowNewERModal] = useState(false)

  // Initial ER Patients state with dummy fallback data for clean render
  const [erPatients, setErPatients] = useState([
    { id: 'er-1', patient_name: 'Tariq Mehmood', gender: 'M', age: 45, triage: 'red', complaint: 'Acute Chest Pain & Dyspnea', arrival_time: '10 mins ago', doctor: 'Dr. Sarah Ahmed', bed: 'ER Bed 01', status: 'IN_TRAUMA_BAY' },
    { id: 'er-2', patient_name: 'Zainab Bibi', gender: 'F', age: 32, triage: 'yellow', complaint: 'High Grade Fever & Vomiting', arrival_time: '25 mins ago', doctor: 'Dr. Usman Khan', bed: 'ER Bed 04', status: 'TRIAGED' },
    { id: 'er-3', patient_name: 'Unknown Male (Trauma)', gender: 'M', age: 28, triage: 'red', complaint: 'RTA Road Trauma & Fractures', arrival_time: '5 mins ago', doctor: 'Dr. Ali Raza', bed: 'Resus Bay 01', status: 'IN_RESUS' },
  ])

  const filteredPatients = erPatients.filter(p => {
    const matchesSearch = p.patient_name.toLowerCase().includes(searchQuery.toLowerCase()) || p.complaint.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesTriage = triageFilter === 'ALL' || p.triage === triageFilter.toLowerCase()
    return matchesSearch && matchesTriage
  })

  const handleCreateERPatient = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const newPatient = {
      id: `er-${Date.now()}`,
      patient_name: fd.get('patient_name') || 'Emergency Patient',
      gender: fd.get('gender') || 'M',
      age: fd.get('age') || 30,
      triage: fd.get('triage') || 'red',
      complaint: fd.get('complaint') || 'Emergency Trauma',
      arrival_time: 'Just now',
      doctor: fd.get('doctor') || 'Duty ER Officer',
      bed: fd.get('bed') || 'ER Bay 02',
      status: 'TRIAGED'
    }
    setErPatients([newPatient, ...erPatients])
    toast.success(`🚨 Emergency Patient Registered (${newPatient.triage.toUpperCase()})`)
    setShowNewERModal(false)
  }

  const getTriageBadge = (triage) => {
    switch (triage) {
      case 'red': return <span style={{ background: '#ef4444', color: '#fff', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>🔴 Critical (Red)</span>
      case 'yellow': return <span style={{ background: '#f59e0b', color: '#fff', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>🟡 Urgent (Yellow)</span>
      default: return <span style={{ background: '#10b981', color: '#fff', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>🟢 Non-Urgent (Green)</span>
    }
  }

  return (
    <DashboardLayout title="Emergency & Trauma Department (ER)">
      {/* Top Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #7f1d1d 0%, #b91c1c 50%, #dc2626 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(220, 38, 38, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            🚨 Emergency Trauma Center • Live Queue Control
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Emergency ER Triage & Trauma Bay
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Real-time critical patient tracking, triage scoring, & bed assignment.
          </p>
        </div>

        <button
          onClick={() => setShowNewERModal(true)}
          style={{
            background: '#ffffff', color: '#991b1b', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
          }}
        >
          <Ambulance size={18} /> Register ER Arrival
        </button>
      </div>

      {/* KPI Stats Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #fee2e2', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#991b1b', fontWeight: 700 }}>CRITICAL (RED)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#dc2626' }}>{erPatients.filter(p => p.triage === 'red').length}</div>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #fef3c7', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700 }}>URGENT (YELLOW)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#d97706' }}>{erPatients.filter(p => p.triage === 'yellow').length}</div>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #d1fae5', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 700 }}>TOTAL ER PATIENTS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669' }}>{erPatients.length}</div>
        </div>
      </div>

      {/* Search & Filter controls */}
      <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <SearchBar
            placeholder="Search ER patient name, chief complaint, triage level..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {['ALL', 'RED', 'YELLOW', 'GREEN'].map(t => (
            <button
              key={t}
              onClick={() => setTriageFilter(t)}
              style={{
                padding: '6px 14px', borderRadius: '8px', border: '1px solid #cbd5e1',
                background: triageFilter === t ? '#1e293b' : '#f8fafc',
                color: triageFilter === t ? '#ffffff' : '#475569',
                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer'
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* ER Queue Table */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        {filteredPatients.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            <Activity size={48} style={{ marginBottom: '12px', color: '#cbd5e1' }} />
            <h4>No emergency patients matching query</h4>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '12px 16px' }}>Triage Priority</th>
                <th style={{ padding: '12px 16px' }}>Patient Name</th>
                <th style={{ padding: '12px 16px' }}>Chief Complaint</th>
                <th style={{ padding: '12px 16px' }}>Assigned ER Doctor</th>
                <th style={{ padding: '12px 16px' }}>Bed / Bay</th>
                <th style={{ padding: '12px 16px' }}>Arrival Time</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9', background: p.triage === 'red' ? '#fff5f5' : 'transparent' }}>
                  <td style={{ padding: '12px 16px' }}>{getTriageBadge(p.triage)}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>
                    {p.patient_name} <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 400 }}>({p.gender}, {p.age}y)</span>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#334155' }}>{p.complaint}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{p.doctor}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 700 }}>
                      {p.bed}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8rem' }}>{p.arrival_time}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: '12px', background: '#f1f5f9', color: '#334155' }}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* NEW ER REGISTRATION MODAL */}
      {showNewERModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '500px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#dc2626', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Ambulance size={22} /> Quick ER Registration & Triage
            </h3>

            <form onSubmit={handleCreateERPatient}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Patient Name / Identifier *</label>
                <input name="patient_name" defaultValue="Unknown ER Arrival" className="form-control" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Gender</label>
                  <select name="gender" className="form-control">
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                    <option value="O">Other</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Age</label>
                  <input name="age" type="number" defaultValue="35" className="form-control" />
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Triage Score *</label>
                <select name="triage" className="form-control" defaultValue="red">
                  <option value="red">🔴 Critical (Red - Resuscitation)</option>
                  <option value="yellow">🟡 Urgent (Yellow - Emergency)</option>
                  <option value="green">🟢 Non-Urgent (Green)</option>
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Chief Complaint / Symptoms</label>
                <textarea name="complaint" rows={2} defaultValue="Chest pain / Severe bleeding" className="form-control" />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNewERModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#dc2626', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Confirm ER Arrival
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
