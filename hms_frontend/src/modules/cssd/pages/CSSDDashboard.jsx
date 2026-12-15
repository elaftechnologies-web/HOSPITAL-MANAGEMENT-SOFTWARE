import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { Activity, ShieldCheck, Plus, Search, Filter, Clock, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function CSSDDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [showNewBatchModal, setShowNewBatchModal] = useState(false)

  const [batches, setBatches] = useState([
    { id: 'cssd-1', tray_name: 'Major Laparotomy Surgical Tray #01', batch_id: 'AUT-2026-0818-A', method: 'Autoclave (Steam)', sterilized_at: '2026-08-18 07:00 AM', expiry_date: '2026-08-25', status: 'STERILE', used_in: 'OT Complex 01' },
    { id: 'cssd-2', tray_name: 'Orthopedic Bone Instrument Set #03', batch_id: 'ETO-2026-0817-B', method: 'ETO Gas Sterilization', sterilized_at: '2026-08-17 04:00 PM', expiry_date: '2026-09-17', status: 'STERILE', used_in: 'None' },
    { id: 'cssd-3', tray_name: 'ENT Diagnostic Endoscopy Kit #02', batch_id: 'AUT-2026-0810-C', method: 'Autoclave (Steam)', sterilized_at: '2026-08-10 09:00 AM', expiry_date: '2026-08-17', status: 'EXPIRED', used_in: 'None' },
  ])

  const handleCreateBatch = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const newBatch = {
      id: `cssd-${Date.now()}`,
      tray_name: fd.get('tray_name') || 'Surgical Instrument Set',
      batch_id: `AUT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      method: fd.get('method') || 'Autoclave (Steam)',
      sterilized_at: 'Just now',
      expiry_date: '2026-08-25',
      status: 'STERILE',
      used_in: 'Unassigned'
    }
    setBatches([newBatch, ...batches])
    toast.success(`💨 Sterilization Batch ${newBatch.batch_id} Logged as STERILE!`)
    setShowNewBatchModal(false)
  }

  return (
    <DashboardLayout title="CSSD Sterilization Supply Tracking">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 50%, #075985 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(3, 105, 161, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            💨 Central Sterile Supply Department (CSSD)
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Instrument Sterilization Trays & Expiry Tracking
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Autoclave batch compliance, sterility shelf-life tracking, and OT surgical tray assignment.
          </p>
        </div>

        <button
          onClick={() => setShowNewBatchModal(true)}
          style={{
            background: '#ffffff', color: '#0369a1', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
          }}
        >
          <ShieldCheck size={18} /> Log Sterilization Batch
        </button>
      </div>

      {/* Batch Table */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <th style={{ padding: '12px 16px' }}>Batch ID</th>
              <th style={{ padding: '12px 16px' }}>Instrument Tray Set</th>
              <th style={{ padding: '12px 16px' }}>Sterilization Method</th>
              <th style={{ padding: '12px 16px' }}>Sterilized Date</th>
              <th style={{ padding: '12px 16px' }}>Sterility Expiry</th>
              <th style={{ padding: '12px 16px' }}>Used in OT</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {batches.map(b => (
              <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '12px 16px', fontWeight: 800, fontFamily: 'monospace', color: '#0284c7' }}>{b.batch_id}</td>
                <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{b.tray_name}</td>
                <td style={{ padding: '12px 16px', color: '#334155' }}>{b.method}</td>
                <td style={{ padding: '12px 16px', color: '#64748b' }}>{b.sterilized_at}</td>
                <td style={{ padding: '12px 16px', fontWeight: 600 }}>{b.expiry_date}</td>
                <td style={{ padding: '12px 16px', color: '#0369a1', fontWeight: 600 }}>{b.used_in}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px', background: b.status === 'STERILE' ? '#d1fae5' : '#fee2e2', color: b.status === 'STERILE' ? '#065f46' : '#991b1b' }}>
                    {b.status === 'STERILE' ? '✅ Sterile' : '⚠️ Sterility Expired'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* NEW BATCH MODAL */}
      {showNewBatchModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '480px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#0369a1', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={22} /> Log Sterilization Batch (CSSD)
            </h3>

            <form onSubmit={handleCreateBatch}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Instrument Set / Tray Name *</label>
                <input name="tray_name" placeholder="e.g. Laparoscopic Surgical Set #01" className="form-control" required />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Sterilization Method</label>
                <select name="method" className="form-control">
                  <option value="Autoclave (Steam High Temp)">Autoclave (Steam High Temp)</option>
                  <option value="ETO Gas Sterilization">ETO Gas Sterilization</option>
                  <option value="Plasma Sterilization">Plasma Sterilization</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNewBatchModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#0369a1', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Save Sterilization Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
