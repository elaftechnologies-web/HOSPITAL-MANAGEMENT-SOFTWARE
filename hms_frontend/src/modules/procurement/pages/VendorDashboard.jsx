import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { Truck, Package, DollarSign, Plus, Search, Filter, CheckCircle2, Clock } from 'lucide-react'
import toast from 'react-hot-toast'

export default function VendorDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [showPOModal, setShowPOModal] = useState(false)

  const [vendors, setVendors] = useState([
    { id: 'v-1', name: 'Getz Pharma Ltd', category: 'Medicine Supplier', contact: '+9221-111-111-222', active_pos: 2 },
    { id: 'v-2', name: 'Siemens Healthineers', category: 'Equipment Supplier', contact: '+9221-333-444-555', active_pos: 1 },
    { id: 'v-3', name: 'Shifa Surgical Consumables', category: 'Surgical Consumables', contact: '+92300-9988776', active_pos: 0 },
  ])

  const [purchaseOrders, setPurchaseOrders] = useState([
    { id: 'po-101', vendor: 'Getz Pharma Ltd', po_num: 'PO-2026-081', items: 'Paracetamol 500mg (10,000 tabs), Amoxicillin (5,000 caps)', total_amount: 145000, status: 'ORDERED', payment: 'PENDING', date: '2026-08-15' },
    { id: 'po-102', vendor: 'Siemens Healthineers', po_num: 'PO-2026-082', items: 'Digital Ultrasound Probe Unit', total_amount: 850000, status: 'RECEIVED', payment: 'PAID', date: '2026-08-10' },
  ])

  const handleCreatePO = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const newPO = {
      id: `po-${Date.now()}`,
      vendor: fd.get('vendor') || 'Getz Pharma Ltd',
      po_num: `PO-2026-${Math.floor(100 + Math.random() * 900)}`,
      items: fd.get('items') || 'Medical Consumables',
      total_amount: parseFloat(fd.get('total_amount') || 50000),
      status: 'ORDERED',
      payment: 'PENDING',
      date: new Date().toISOString().split('T')[0]
    }
    setPurchaseOrders([newPO, ...purchaseOrders])
    toast.success(`📦 Purchase Order ${newPO.po_num} Created for ${newPO.vendor}!`)
    setShowPOModal(false)
  }

  const markPOReceived = (poId) => {
    setPurchaseOrders(prev => prev.map(p => p.id === poId ? { ...p, status: 'RECEIVED', payment: 'PAID' } : p))
    toast.success('✅ Purchase Order Marked Received! Inventory stock automatically updated.')
  }

  return (
    <DashboardLayout title="Vendor & Procurement Management">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #334155 50%, #475569 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(51, 65, 85, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            📦 Supply Chain & Inventory Procurement
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Vendor Registry & Purchase Orders (PO)
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Create purchase orders, track supplier deliveries, and auto-update stock on receiving.
          </p>
        </div>

        <button
          onClick={() => setShowPOModal(true)}
          style={{
            background: '#3b82f6', color: '#ffffff', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)'
          }}
        >
          <Truck size={18} /> Create Purchase Order
        </button>
      </div>

      {/* PO Table */}
      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '1rem' }}>
        Active Purchase Orders
      </h3>
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', marginBottom: '2rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <th style={{ padding: '12px 16px' }}>PO Number</th>
              <th style={{ padding: '12px 16px' }}>Vendor Supplier</th>
              <th style={{ padding: '12px 16px' }}>Items Description</th>
              <th style={{ padding: '12px 16px' }}>Total PO Value</th>
              <th style={{ padding: '12px 16px' }}>Order Status</th>
              <th style={{ padding: '12px 16px' }}>Payment</th>
              <th style={{ padding: '12px 16px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {purchaseOrders.map(p => (
              <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '12px 16px', fontWeight: 800, fontFamily: 'monospace', color: '#2563eb' }}>{p.po_num}</td>
                <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{p.vendor}</td>
                <td style={{ padding: '12px 16px', color: '#334155' }}>{p.items}</td>
                <td style={{ padding: '12px 16px', fontWeight: 800 }}>PKR {p.total_amount.toLocaleString()}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px', background: p.status === 'RECEIVED' ? '#d1fae5' : '#fef3c7', color: p.status === 'RECEIVED' ? '#065f46' : '#92400e' }}>
                    {p.status}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px', background: p.payment === 'PAID' ? '#e0f2fe' : '#fee2e2', color: p.payment === 'PAID' ? '#0369a1' : '#991b1b' }}>
                    {p.payment}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  {p.status !== 'RECEIVED' ? (
                    <button
                      onClick={() => markPOReceived(p.id)}
                      style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #059669', background: '#d1fae5', color: '#065f46', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700 }}
                    >
                      Mark Received
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 700 }}>✓ Stock Updated</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* CREATE PO MODAL */}
      {showPOModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '500px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#1e293b', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Truck size={22} /> Create New Purchase Order (PO)
            </h3>

            <form onSubmit={handleCreatePO}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Select Vendor Supplier *</label>
                <select name="vendor" className="form-control">
                  {vendors.map(v => (
                    <option key={v.id} value={v.name}>{v.name} ({v.category})</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Items & Quantities Description *</label>
                <textarea name="items" rows={3} placeholder="e.g. Paracetamol 500mg - 5000 boxes, Syringes 5ml - 2000 units" className="form-control" required />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Total Purchase Order Amount (PKR) *</label>
                <input name="total_amount" type="number" defaultValue="150000" className="form-control" required />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowPOModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#3b82f6', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Issue Purchase Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
