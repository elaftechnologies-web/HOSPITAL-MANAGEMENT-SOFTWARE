import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { MessageSquare, Star, Plus, Search, Filter, CheckCircle2, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function FeedbackDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)

  const [feedbacks, setFeedbacks] = useState([
    { id: 'fb-1', patient_name: 'Ahmed Ali', type: 'Compliment', department: 'General Medicine', rating: 5, comments: 'Extremely professional care by Dr. Tariq. Clean nursing staff.', status: 'RESOLVED', date: '2026-08-16' },
    { id: 'fb-2', patient_name: 'Farida Khan', type: 'Complaint', department: 'Pharmacy', rating: 2, comments: 'Waiting time at pharmacy counter was over 40 mins.', status: 'UNDER_REVIEW', date: '2026-08-17' },
    { id: 'fb-3', patient_name: 'Usman Farooq', type: 'Suggestion', department: 'Laboratory', rating: 4, comments: 'Online PDF report download link via SMS would be helpful.', status: 'OPEN', date: '2026-08-18' },
  ])

  const filteredFeedbacks = feedbacks.filter(f => {
    const matchesSearch = f.patient_name.toLowerCase().includes(searchQuery.toLowerCase()) || f.comments.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesType = typeFilter === 'ALL' || f.type === typeFilter
    return matchesSearch && matchesType
  })

  const handleAddFeedback = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const newFb = {
      id: `fb-${Date.now()}`,
      patient_name: fd.get('patient_name') || 'Anonymous Patient',
      type: fd.get('type') || 'Compliment',
      department: fd.get('department') || 'General OPD',
      rating: parseInt(fd.get('rating') || '5'),
      comments: fd.get('comments') || 'Great service!',
      status: 'OPEN',
      date: new Date().toISOString().split('T')[0]
    }
    setFeedbacks([newFb, ...feedbacks])
    toast.success(`⭐ Feedback Logged for ${newFb.department}!`)
    setShowFeedbackModal(false)
  }

  const renderStars = (rating) => {
    return Array.from({ length: 5 }).map((_, i) => (
      <Star key={i} size={14} fill={i < rating ? '#f59e0b' : 'none'} color={i < rating ? '#f59e0b' : '#cbd5e1'} />
    ))
  }

  return (
    <DashboardLayout title="Patient Feedback & Complaint System">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 50%, #4f46e5 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(79, 70, 229, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            💬 Patient Experience & Quality Control
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Patient Feedback & Complaint Resolution System
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            5-Star ratings, compliment logs, and department complaint resolution workflows.
          </p>
        </div>

        <button
          onClick={() => setShowFeedbackModal(true)}
          style={{
            background: '#ffffff', color: '#3730a3', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
          }}
        >
          <MessageSquare size={18} /> Submit Patient Feedback
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e0e7ff', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#4338ca', fontWeight: 700 }}>AVG PATIENT SATISFACTION</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#4338ca', display: 'flex', alignItems: 'center', gap: '6px' }}>
            4.6 <Star size={22} fill="#f59e0b" color="#f59e0b" />
          </div>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #fee2e2', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#991b1b', fontWeight: 700 }}>OPEN COMPLAINTS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#dc2626' }}>
            {feedbacks.filter(f => f.type === 'Complaint' && f.status !== 'RESOLVED').length}
          </div>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #d1fae5', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', color: '#065f46', fontWeight: 700 }}>RESOLVED FEEDBACKS</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669' }}>
            {feedbacks.filter(f => f.status === 'RESOLVED').length}
          </div>
        </div>
      </div>

      {/* Feedbacks List */}
      <div style={{ display: 'grid', gap: '1rem' }}>
        {filteredFeedbacks.map(f => (
          <div key={f.id} style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '1.25rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{
                  fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px',
                  background: f.type === 'Compliment' ? '#d1fae5' : f.type === 'Complaint' ? '#fee2e2' : '#e0f2fe',
                  color: f.type === 'Compliment' ? '#065f46' : f.type === 'Complaint' ? '#991b1b' : '#0369a1'
                }}>
                  {f.type}
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#475569' }}>• {f.department}</span>
              </div>
              <div style={{ display: 'flex', gap: '2px' }}>{renderStars(f.rating)}</div>
            </div>

            <h4 style={{ margin: '0 0 6px', fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>
              {f.patient_name}
            </h4>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#334155', lineHeight: 1.5 }}>
              "{f.comments}"
            </p>
          </div>
        ))}
      </div>

      {/* ADD FEEDBACK MODAL */}
      {showFeedbackModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '500px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#3730a3', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={22} /> Log Patient Feedback / Complaint
            </h3>

            <form onSubmit={handleAddFeedback}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Patient Name *</label>
                <input name="patient_name" placeholder="Patient Name" className="form-control" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Feedback Type</label>
                  <select name="type" className="form-control">
                    <option value="Compliment">Compliment</option>
                    <option value="Complaint">Complaint</option>
                    <option value="Suggestion">Suggestion</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Department</label>
                  <select name="department" className="form-control">
                    <option value="General Medicine">General Medicine</option>
                    <option value="Pharmacy">Pharmacy</option>
                    <option value="Laboratory">Laboratory</option>
                    <option value="Emergency">Emergency</option>
                    <option value="Billing">Billing</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Star Rating (1 - 5 Stars)</label>
                <select name="rating" className="form-control" defaultValue="5">
                  <option value="5">5 Stars — Excellent</option>
                  <option value="4">4 Stars — Very Good</option>
                  <option value="3">3 Stars — Average</option>
                  <option value="2">2 Stars — Poor</option>
                  <option value="1">1 Star — Very Poor</option>
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Feedback Comments / Complaint Details</label>
                <textarea name="comments" rows={3} placeholder="Provide details..." className="form-control" required />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowFeedbackModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#3730a3', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Submit Feedback
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
