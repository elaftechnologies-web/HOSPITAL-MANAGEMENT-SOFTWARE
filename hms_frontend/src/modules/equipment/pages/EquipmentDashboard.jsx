import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { Wrench, ShieldAlert, Plus, Search, Filter, CheckCircle2, AlertTriangle, Activity } from 'lucide-react'
import toast from 'react-hot-toast'

export default function EquipmentDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [showNewAssetModal, setShowNewAssetModal] = useState(false)

  const [assets, setAssets] = useState([
    { id: 'ast-1', name: 'GE Optima CT Scanner 64-Slice', category: 'Diagnostic', serial: 'GE-CT-88910', location: 'Radiology Room 02', maintenance_due: '2026-09-01', warranty_expiry: '2028-05-15', status: 'WORKING' },
    { id: 'ast-2', name: 'Dräger Fabius Anesthesia Workstation', category: 'Life Support', serial: 'DR-AN-44120', location: 'OT Complex 01', maintenance_due: '2026-08-20', warranty_expiry: '2027-11-30', status: 'WORKING' },
    { id: 'ast-3', name: 'Mindray BeneVision Patient Monitor', category: 'Life Support', serial: 'MN-MON-9910', location: 'ICU Bed 03', maintenance_due: '2026-08-10', warranty_expiry: '2026-08-01', status: 'UNDER_MAINTENANCE' },
    { id: 'ast-4', name: 'Defibrillator Zoll R-Series', category: 'Emergency', serial: 'ZL-DEF-1102', location: 'ER Trauma Bay', maintenance_due: '2026-08-28', warranty_expiry: '2029-01-10', status: 'WORKING' },
  ])

  const filteredAssets = assets.filter(a => {
    const matchesSearch = a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.serial.toLowerCase().includes(searchQuery.toLowerCase()) || a.location.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const toggleAssetStatus = (assetId) => {
    setAssets(prev => prev.map(a => {
      if (a.id === assetId) {
        const nextStatus = a.status === 'WORKING' ? 'UNDER_MAINTENANCE' : 'WORKING'
        toast.success(`🔧 Asset ${a.name} status updated to ${nextStatus}!`)
        return { ...a, status: nextStatus }
      }
      return a
    }))
  }

  const handleAddAsset = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const newAsset = {
      id: `ast-${Date.now()}`,
      name: fd.get('name') || 'Medical Equipment',
      category: fd.get('category') || 'General',
      serial: fd.get('serial') || `SN-${Math.floor(1000 + Math.random() * 9000)}`,
      location: fd.get('location') || 'General Ward',
      maintenance_due: '2026-10-01',
      warranty_expiry: '2028-01-01',
      status: 'WORKING'
    }
    setAssets([newAsset, ...assets])
    toast.success(`⚙️ Asset ${newAsset.name} Registered to Equipment Inventory!`)
    setShowNewAssetModal(false)
  }

  return (
    <DashboardLayout title="Medical Equipment & Asset Management">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #3b82f6 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(59, 130, 246, 0.25)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            ⚙️ Bio-Medical Engineering • Asset Maintenance
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Medical Equipment & Out-of-Service Locker
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Track machine warranties, preventive maintenance due dates, and out-of-service locks.
          </p>
        </div>

        <button
          onClick={() => setShowNewAssetModal(true)}
          style={{
            background: '#ffffff', color: '#0f172a', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
          }}
        >
          <Wrench size={18} /> Register New Equipment
        </button>
      </div>

      {/* Equipment Table */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <th style={{ padding: '12px 16px' }}>Equipment Name</th>
              <th style={{ padding: '12px 16px' }}>Serial Number</th>
              <th style={{ padding: '12px 16px' }}>Category</th>
              <th style={{ padding: '12px 16px' }}>Location / Room</th>
              <th style={{ padding: '12px 16px' }}>Maintenance Due</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px' }}>Lock / Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredAssets.map(a => (
              <tr key={a.id} style={{ borderBottom: '1px solid #f1f5f9', background: a.status === 'UNDER_MAINTENANCE' ? '#fff5f5' : 'transparent' }}>
                <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{a.name}</td>
                <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontWeight: 600 }}>{a.serial}</td>
                <td style={{ padding: '12px 16px', color: '#64748b' }}>{a.category}</td>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: '#2563eb' }}>{a.location}</td>
                <td style={{ padding: '12px 16px', color: '#475569' }}>{a.maintenance_due}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px', background: a.status === 'WORKING' ? '#d1fae5' : '#fee2e2', color: a.status === 'WORKING' ? '#065f46' : '#991b1b' }}>
                    {a.status === 'WORKING' ? '🟢 Working' : '🛠️ Out of Service'}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <button
                    onClick={() => toggleAssetStatus(a.id)}
                    style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700 }}
                  >
                    {a.status === 'WORKING' ? '🔒 Mark Out-of-Service' : '✅ Mark Functional'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ADD ASSET MODAL */}
      {showNewAssetModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '480px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#0f172a', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wrench size={22} /> Register Medical Equipment Asset
            </h3>

            <form onSubmit={handleAddAsset}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Equipment / Machine Name *</label>
                <input name="name" placeholder="e.g. GE Ultrasound System" className="form-control" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Serial Number</label>
                  <input name="serial" defaultValue="SN-99812" className="form-control" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Category</label>
                  <select name="category" className="form-control">
                    <option value="Diagnostic">Diagnostic</option>
                    <option value="Life Support">Life Support</option>
                    <option value="Surgical">Surgical</option>
                    <option value="Emergency">Emergency</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Location / Ward Room *</label>
                <input name="location" defaultValue="OT Complex 02" className="form-control" required />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNewAssetModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#0f172a', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Save Equipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
