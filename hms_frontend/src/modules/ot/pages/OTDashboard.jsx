import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import SearchBar from '../../../shared/components/common/SearchBar'
import { Syringe, Clock, UserCheck, Activity, Plus, Search, Calendar, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function OTDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [showNewOTModal, setShowNewOTModal] = useState(false)

  const [surgeries, setSurgeries] = useState([
    { id: 'ot-1', patient_name: 'Haroon Khan', ot_room: 'OT Complex 01', procedure: 'Laparoscopic Cholecystectomy', surgeon: 'Dr. Tariq Doctor', anesthetist: 'Dr. Ayesha Malik', scheduled_time: '11:30 AM', status: 'IN_PROGRESS' },
    { id: 'ot-2', patient_name: 'Shagufta Parveen', ot_room: 'OT Complex 02', procedure: 'Elective Cesarean Section', surgeon: 'Dr. Rabia Obstetrician', anesthetist: 'Dr. Ayesha Malik', scheduled_time: '02:00 PM', status: 'SCHEDULED' },
    { id: 'ot-3', patient_name: 'Muhammad Imran', ot_room: 'OT Complex 03', procedure: 'Open Reduction Internal Fixation (ORIF)', surgeon: 'Dr. Kamran Ortho', anesthetist: 'Dr. Faisal Anesthesia', scheduled_time: '04:30 PM', status: 'SCHEDULED' },
  ])

  const filteredSurgeries = surgeries.filter(s =>
    s.patient_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.procedure.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.surgeon.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleBookSurgery = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const newSurgery = {
      id: `ot-${Date.now()}`,
      patient_name: fd.get('patient_name') || 'Surgical Patient',
      ot_room: fd.get('ot_room') || 'OT Complex 01',
      procedure: fd.get('procedure') || 'General Surgery',
      surgeon: fd.get('surgeon') || 'Dr. Lead Surgeon',
      anesthetist: fd.get('anesthetist') || 'Duty Anesthetist',
      scheduled_time: fd.get('scheduled_time') || '03:00 PM',
      status: 'SCHEDULED'
    }
    setSurgeries([newSurgery, ...surgeries])
    toast.success(`💉 Surgery Scheduled in ${newSurgery.ot_room}!`)
    setShowNewOTModal(false)
  }

  return (
    <DashboardLayout title="Operation Theatre (OT) Management">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(67, 56, 202, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            💉 Surgical Complex • Operation Theatre Schedule
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Operation Theatre (OT) Roster & Surgery Booking
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Track active surgeries, OT room occupancy, and surgical teams in real time.
          </p>
        </div>

        <button
          onClick={() => setShowNewOTModal(true)}
          style={{
            background: '#ffffff', color: '#312e81', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
          }}
        >
          <Syringe size={18} /> Schedule Surgery
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e0e7ff', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#4338ca', fontWeight: 700 }}>SURGERY IN PROGRESS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#4338ca' }}>{surgeries.filter(s => s.status === 'IN_PROGRESS').length}</div>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #fef3c7', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700 }}>SCHEDULED TODAY</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#d97706' }}>{surgeries.filter(s => s.status === 'SCHEDULED').length}</div>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #d1fae5', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 700 }}>AVAILABLE OT THEATRES</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669' }}>4 Rooms</div>
        </div>
      </div>

      {/* Search Input */}
      <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', marginBottom: '1.5rem' }}>
        <SearchBar
          placeholder="Search OT by patient name, procedure, or surgeon..."
          value={searchQuery}
          onChange={setSearchQuery}
        />
      </div>

      {/* Surgery Table */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        {filteredSurgeries.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            <Syringe size={48} style={{ marginBottom: '12px', color: '#cbd5e1' }} />
            <h4>No scheduled surgeries matching filter</h4>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '12px 16px' }}>OT Theatre</th>
                <th style={{ padding: '12px 16px' }}>Patient Name</th>
                <th style={{ padding: '12px 16px' }}>Procedure Name</th>
                <th style={{ padding: '12px 16px' }}>Lead Surgeon</th>
                <th style={{ padding: '12px 16px' }}>Anesthetist</th>
                <th style={{ padding: '12px 16px' }}>Scheduled Time</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredSurgeries.map(s => (
                <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#312e81' }}>{s.ot_room}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{s.patient_name}</td>
                  <td style={{ padding: '12px 16px', color: '#334155' }}>{s.procedure}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>{s.surgeon}</td>
                  <td style={{ padding: '12px 16px', color: '#64748b' }}>{s.anesthetist}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#2563eb' }}>{s.scheduled_time}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px',
                      background: s.status === 'IN_PROGRESS' ? '#ef4444' : '#f59e0b',
                      color: '#ffffff'
                    }}>
                      {s.status === 'IN_PROGRESS' ? '🔴 Surgery In Progress' : '🟡 Scheduled'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* SCHEDULE OT MODAL */}
      {showNewOTModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '500px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#312e81', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Syringe size={22} /> Schedule New Surgery (OT)
            </h3>

            <form onSubmit={handleBookSurgery}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Patient Name *</label>
                <input name="patient_name" placeholder="Patient Name" className="form-control" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Select OT Room</label>
                  <select name="ot_room" className="form-control">
                    <option value="OT Complex 01">OT Complex 01</option>
                    <option value="OT Complex 02">OT Complex 02</option>
                    <option value="OT Complex 03">OT Complex 03</option>
                    <option value="Emergency OT">Emergency OT</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Scheduled Time</label>
                  <input name="scheduled_time" defaultValue="02:30 PM" className="form-control" />
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Procedure / Surgery Name *</label>
                <input name="procedure" placeholder="e.g. Appendectomy" className="form-control" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Lead Surgeon</label>
                  <input name="surgeon" defaultValue="Dr. Tariq Doctor" className="form-control" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Anesthetist</label>
                  <input name="anesthetist" defaultValue="Dr. Ayesha Anesthesia" className="form-control" />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNewOTModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#312e81', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Confirm Surgery Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
