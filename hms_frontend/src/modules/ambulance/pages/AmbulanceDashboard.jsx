import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { Ambulance, Phone, MapPin, Plus, Search, Filter, CheckCircle2, Clock } from 'lucide-react'
import toast from 'react-hot-toast'

export default function AmbulanceDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [showDispatchModal, setShowDispatchModal] = useState(false)

  const [fleet, setFleet] = useState([
    { id: 'amb-1', vehicle_no: 'AMB-101 (ICU Van)', driver_name: 'Muhammad Ramzan', phone: '+923001239876', status: 'AVAILABLE', location: 'Hospital Base' },
    { id: 'amb-2', vehicle_no: 'AMB-102 (Basic Support)', driver_name: 'Tariq Mahmood', phone: '+923004561234', status: 'DISPATCHED', location: 'En Route to Gulshan Block 4' },
    { id: 'amb-3', vehicle_no: 'AMB-103 (Advanced Life Support)', driver_name: 'Sajid Ali', phone: '+923007894561', status: 'RETURNING', location: 'Returning from Civil Hospital' },
    { id: 'amb-4', vehicle_no: 'AMB-104 (Standard Van)', driver_name: 'Zahid Khan', phone: '+923006549870', status: 'MAINTENANCE', location: 'Workshop' },
  ])

  const [dispatches, setDispatches] = useState([
    { id: 'disp-1', vehicle_no: 'AMB-102', patient_name: 'Unknown Male', pickup: 'Gulshan Block 4, Karachi', destination: 'Emergency ER Trauma Bay', purpose: 'RTA Road Accident', status: 'EN_ROUTE' },
  ])

  const handleDispatch = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const newDisp = {
      id: `disp-${Date.now()}`,
      vehicle_no: fd.get('vehicle_no') || 'AMB-101',
      patient_name: fd.get('patient_name') || 'Emergency Pickup',
      pickup: fd.get('pickup') || 'Pickup Location',
      destination: fd.get('destination') || 'HMS System ER Trauma Bay',
      purpose: fd.get('purpose') || 'Emergency Transfer',
      status: 'DISPATCHED'
    }
    setDispatches([newDisp, ...dispatches])
    setFleet(prev => prev.map(f => f.vehicle_no === newDisp.vehicle_no ? { ...f, status: 'DISPATCHED', location: `En Route to ${newDisp.pickup}` } : f))
    toast.success(`🚑 Ambulance ${newDisp.vehicle_no} Dispatched to ${newDisp.pickup}!`)
    setShowDispatchModal(false)
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'AVAILABLE': return <span style={{ background: '#d1fae5', color: '#065f46', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>🟢 Available</span>
      case 'DISPATCHED': return <span style={{ background: '#fee2e2', color: '#991b1b', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>🔴 Dispatched</span>
      case 'RETURNING': return <span style={{ background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>🟡 Returning</span>
      default: return <span style={{ background: '#f1f5f9', color: '#475569', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>🛠️ Maintenance</span>
    }
  }

  return (
    <DashboardLayout title="Ambulance Fleet & Dispatch Management">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 50%, #3b82f6 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(59, 130, 246, 0.25)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            🚑 Emergency Transport Service • Live Fleet Control
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Ambulance Fleet & Dispatch Tracker
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Live vehicle status, driver assignment, and emergency dispatch tracking.
          </p>
        </div>

        <button
          onClick={() => setShowDispatchModal(true)}
          style={{
            background: '#ef4444', color: '#ffffff', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)'
          }}
        >
          <Ambulance size={18} /> New Emergency Dispatch
        </button>
      </div>

      {/* Fleet Status Grid */}
      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
        Live Ambulance Fleet Status
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {fleet.map(v => (
          <div key={v.id} style={{ background: '#ffffff', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>{v.vehicle_no}</div>
              {getStatusBadge(v.status)}
            </div>
            <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '4px' }}>
              Driver: <strong>{v.driver_name}</strong>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#2563eb', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Phone size={14} /> {v.phone}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <MapPin size={14} color="#ef4444" /> {v.location}
            </div>
          </div>
        ))}
      </div>

      {/* DISPATCH MODAL */}
      {showDispatchModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '500px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#ef4444', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Ambulance size={22} /> Dispatch Emergency Ambulance
            </h3>

            <form onSubmit={handleDispatch}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Select Available Ambulance *</label>
                <select name="vehicle_no" className="form-control">
                  {fleet.filter(f => f.status === 'AVAILABLE').map(f => (
                    <option key={f.id} value={f.vehicle_no}>{f.vehicle_no} — Driver: {f.driver_name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Patient Name / Description</label>
                <input name="patient_name" defaultValue="Emergency Patient Pickup" className="form-control" />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Pickup Location Address *</label>
                <input name="pickup" placeholder="e.g. House 45, Street 12, Gulshan Karachi" className="form-control" required />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Destination</label>
                <input name="destination" defaultValue="HMS System ER Trauma Bay" className="form-control" />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowDispatchModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#ef4444', color: '#fff', fontWeight: 800 }}>
                  <Ambulance size={16} style={{ marginRight: 4 }} /> Confirm Ambulance Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
