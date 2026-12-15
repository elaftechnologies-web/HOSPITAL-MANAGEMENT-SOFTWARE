import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { Share2, FileText, Plus, Search, Filter, CheckCircle2, UserCheck, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'

export default function ReferralDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [showReferralModal, setShowReferralModal] = useState(false)

  const [referrals, setReferrals] = useState([
    { id: 'ref-1', patient_name: 'Muhammad Tariq', referring_doctor: 'Dr. Tariq Doctor (Gen Med)', referred_to: 'Dr. Kamran Ortho (Orthopedics)', type: 'INTERNAL', reason: 'Post-trauma knee ligament tear evaluation', status: 'ACCEPTED', date: '2026-08-17' },
    { id: 'ref-2', patient_name: 'Shagufta Parveen', referring_doctor: 'Dr. Sarah Ahmed (Cardiology)', referred_to: 'Agha Khan University Hospital (External)', type: 'EXTERNAL', reason: 'Tertiary Care Cardiac Electrophysiology Study', status: 'PENDING', date: '2026-08-18' },
  ])

  const handleCreateReferral = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const newRef = {
      id: `ref-${Date.now()}`,
      patient_name: fd.get('patient_name') || 'Referred Patient',
      referring_doctor: 'Dr. Attending Physician',
      referred_to: fd.get('referred_to') || 'Specialist Doctor / Hospital',
      type: fd.get('type') || 'INTERNAL',
      reason: fd.get('reason') || 'Specialist Opinion Needed',
      status: 'PENDING',
      date: new Date().toISOString().split('T')[0]
    }
    setReferrals([newRef, ...referrals])
    toast.success(`↗️ Referral Letter Issued for ${newRef.patient_name}!`)
    setShowReferralModal(false)
  }

  return (
    <DashboardLayout title="Patient Referral Management">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #1e1b4b 0%, #2e1065 50%, #581c87 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(88, 28, 135, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            ↗️ Care Continuity • Clinical Referrals
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Internal & External Patient Referrals
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Refer patients between internal hospital departments or issue external hospital referral letters.
          </p>
        </div>

        <button
          onClick={() => setShowReferralModal(true)}
          style={{
            background: '#ffffff', color: '#581c87', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
          }}
        >
          <Share2 size={18} /> Issue New Referral
        </button>
      </div>

      {/* Referrals Table */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <th style={{ padding: '12px 16px' }}>Referral Type</th>
              <th style={{ padding: '12px 16px' }}>Patient Name</th>
              <th style={{ padding: '12px 16px' }}>Referring Physician</th>
              <th style={{ padding: '12px 16px' }}>Referred TO (Doctor / Hospital)</th>
              <th style={{ padding: '12px 16px' }}>Clinical Reason</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {referrals.map(r => (
              <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px', background: r.type === 'INTERNAL' ? '#e0f2fe' : '#fce7f3', color: r.type === 'INTERNAL' ? '#0369a1' : '#be185d' }}>
                    {r.type}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{r.patient_name}</td>
                <td style={{ padding: '12px 16px', color: '#475569' }}>{r.referring_doctor}</td>
                <td style={{ padding: '12px 16px', fontWeight: 700, color: '#581c87' }}>{r.referred_to}</td>
                <td style={{ padding: '12px 16px', color: '#334155' }}>{r.reason}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px', background: r.status === 'ACCEPTED' ? '#d1fae5' : '#fef3c7', color: r.status === 'ACCEPTED' ? '#065f46' : '#92400e' }}>
                    {r.status}
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <button
                    onClick={() => toast.success(`Generating PDF Referral Letter for ${r.patient_name}...`)}
                    style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <ExternalLink size={14} /> Print Letter
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* CREATE REFERRAL MODAL */}
      {showReferralModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '500px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#581c87', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Share2 size={22} /> Issue Patient Referral Letter
            </h3>

            <form onSubmit={handleCreateReferral}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Patient Name *</label>
                <input name="patient_name" placeholder="Patient Name" className="form-control" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Referral Type</label>
                  <select name="type" className="form-control">
                    <option value="INTERNAL">Internal (Specialist Doctor)</option>
                    <option value="EXTERNAL">External (Outside Hospital)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Referred TO Doctor / Hospital *</label>
                  <input name="referred_to" placeholder="e.g. Dr. Kamran / AKUH" className="form-control" required />
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Clinical Reason for Referral *</label>
                <textarea name="reason" rows={3} placeholder="Detailed medical reason..." className="form-control" required />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowReferralModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#581c87', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Issue Referral
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
