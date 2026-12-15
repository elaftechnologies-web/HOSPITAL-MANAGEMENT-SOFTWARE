import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { ShieldCheck, CreditCard, DollarSign, Plus, Search, Filter, CheckCircle2, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function InsuranceDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [showNewClaimModal, setShowNewClaimModal] = useState(false)

  const [claims, setClaims] = useState([
    { id: 'clm-1', patient_name: 'Muhammad Aslam', provider: 'State Life Insurance', policy_num: 'SL-99201', tPA_name: 'Sehat Sahulat TPA', total_bill: 85000, coverage_limit: 100000, approved_amount: 85000, patient_copay: 0, status: 'APPROVED', date: '2026-08-15' },
    { id: 'clm-2', patient_name: 'Zubaida Begum', provider: 'Jubilee General Insurance', policy_num: 'JGI-55410', tPA_name: 'MicroEnsure TPA', total_bill: 120000, coverage_limit: 100000, approved_amount: 100000, patient_copay: 20000, status: 'PARTIALLY_APPROVED', date: '2026-08-16' },
    { id: 'clm-3', patient_name: 'Fahad Hassan', provider: 'EFU General Insurance', policy_num: 'EFU-77821', tPA_name: 'EFU Health TPA', total_bill: 45000, coverage_limit: 50000, approved_amount: 0, patient_copay: 45000, status: 'UNDER_REVIEW', date: '2026-08-17' },
  ])

  const filteredClaims = claims.filter(c => {
    const matchesSearch = c.patient_name.toLowerCase().includes(searchQuery.toLowerCase()) || c.provider.toLowerCase().includes(searchQuery.toLowerCase()) || c.policy_num.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleCreateClaim = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const totalBill = parseFloat(fd.get('total_bill') || 50000)
    const limit = parseFloat(fd.get('coverage_limit') || 100000)
    const approved = Math.min(totalBill, limit)
    const copay = Math.max(0, totalBill - approved)

    const newClaim = {
      id: `clm-${Date.now()}`,
      patient_name: fd.get('patient_name') || 'Insured Patient',
      provider: fd.get('provider') || 'State Life Insurance',
      policy_num: fd.get('policy_num') || 'POL-10029',
      tPA_name: fd.get('tPA_name') || 'Health TPA',
      total_bill: totalBill,
      coverage_limit: limit,
      approved_amount: approved,
      patient_copay: copay,
      status: 'SUBMITTED',
      date: new Date().toISOString().split('T')[0]
    }
    setClaims([newClaim, ...claims])
    toast.success(`🛡️ Insurance Claim Submitted! Total Bill PKR ${totalBill.toLocaleString()} (Copay: PKR ${copay.toLocaleString()})`)
    setShowNewClaimModal(false)
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED': return <span style={{ background: '#d1fae5', color: '#065f46', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>✅ Approved</span>
      case 'PARTIALLY_APPROVED': return <span style={{ background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>🟡 Partial Approval</span>
      case 'REJECTED': return <span style={{ background: '#fee2e2', color: '#991b1b', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>❌ Rejected</span>
      default: return <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '3px 10px', borderRadius: '12px', fontWeight: 800, fontSize: '0.75rem' }}>⏳ Under Review</span>
    }
  }

  return (
    <DashboardLayout title="Insurance & TPA Claims Management">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #065f46 0%, #047857 50%, #10b981 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(16, 185, 129, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            🛡️ Financial Services • Insurance & TPA Claims Desk
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Insurance Claims & Patient Copay Splitter
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Automated bill splitting between insurance provider coverage limits & patient copay balances.
          </p>
        </div>

        <button
          onClick={() => setShowNewClaimModal(true)}
          style={{
            background: '#ffffff', color: '#065f46', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
          }}
        >
          <ShieldCheck size={18} /> Submit New TPA Claim
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #d1fae5', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 700 }}>APPROVED TPA CLAIMS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669' }}>
            PKR {claims.reduce((acc, c) => acc + c.approved_amount, 0).toLocaleString()}
          </div>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #fef3c7', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#92400e', fontWeight: 700 }}>PATIENT COPAY BALANCE</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#d97706' }}>
            PKR {claims.reduce((acc, c) => acc + c.patient_copay, 0).toLocaleString()}
          </div>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e0f2fe', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#0369a1', fontWeight: 700 }}>TOTAL CLAIMS PROCESSED</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0284c7' }}>{claims.length} Claims</div>
        </div>
      </div>

      {/* Filter & Search */}
      <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, position: 'relative', minWidth: 240 }}>
          <Search size={18} style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search by patient name, provider, policy number..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '8px 12px 8px 38px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {['ALL', 'APPROVED', 'PARTIALLY_APPROVED', 'UNDER_REVIEW', 'REJECTED'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '6px 14px', borderRadius: '8px', border: '1px solid #cbd5e1',
                background: statusFilter === st ? '#065f46' : '#f8fafc',
                color: statusFilter === st ? '#ffffff' : '#475569',
                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer'
              }}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Claims Table */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        {filteredClaims.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            <ShieldCheck size={48} style={{ marginBottom: '12px', color: '#cbd5e1' }} />
            <h4>No insurance claims matching criteria</h4>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '12px 16px' }}>Patient Name</th>
                <th style={{ padding: '12px 16px' }}>Insurance Provider & TPA</th>
                <th style={{ padding: '12px 16px' }}>Policy No.</th>
                <th style={{ padding: '12px 16px' }}>Total Hospital Bill</th>
                <th style={{ padding: '12px 16px' }}>Insurance Coverage</th>
                <th style={{ padding: '12px 16px' }}>Patient Copay</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredClaims.map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{c.patient_name}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 600 }}>{c.provider}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{c.tPA_name}</div>
                  </td>
                  <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontWeight: 600 }}>{c.policy_num}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 700 }}>PKR {c.total_bill.toLocaleString()}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 800, color: '#059669' }}>PKR {c.approved_amount.toLocaleString()}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 800, color: c.patient_copay > 0 ? '#d97706' : '#059669' }}>
                    PKR {c.patient_copay.toLocaleString()}
                  </td>
                  <td style={{ padding: '12px 16px' }}>{getStatusBadge(c.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* NEW CLAIM MODAL */}
      {showNewClaimModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '520px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#065f46', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={22} /> Generate TPA Insurance Claim
            </h3>

            <form onSubmit={handleCreateClaim}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Insured Patient Name *</label>
                <input name="patient_name" placeholder="Patient Name" className="form-control" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Insurance Provider</label>
                  <input name="provider" defaultValue="State Life Insurance" className="form-control" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Policy / Card No.</label>
                  <input name="policy_num" defaultValue="POL-99482" className="form-control" required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>TPA Administrator</label>
                  <input name="tPA_name" defaultValue="Sehat Sahulat TPA" className="form-control" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Policy Coverage Limit (PKR)</label>
                  <input name="coverage_limit" type="number" defaultValue="100000" className="form-control" required />
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Total Hospital Bill Amount (PKR) *</label>
                <input name="total_bill" type="number" defaultValue="85000" className="form-control" required />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowNewClaimModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#065f46', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Auto-Split & Submit Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
