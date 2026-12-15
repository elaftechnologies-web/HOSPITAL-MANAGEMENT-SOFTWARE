import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import ClickableStatCard from '../../../shared/components/dashboard/ClickableStatCard'
import {
  useGetLabRequestsQuery,
  useGetLabTestsQuery,
  useUpdateLabStatusMutation,
  useAddLabResultMutation,
  useDeleteLabRequestMutation
} from '../services/labApi'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts'
import {
  FlaskConical, Search, X, FileText, Play, Printer,
  CheckCircle2, Trash2, AlertTriangle, Clock, Activity,
  ChevronRight, FileCheck, Layers
} from 'lucide-react'

const STATUS_META = {
  pending:          { label: 'Pending',          color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  sample_collected: { label: 'Sample Collected', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  in_progress:      { label: 'In Progress',      color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  completed:        { label: 'Completed',        color: '#16a34a', bg: 'rgba(22,163,74,0.12)' },
  cancelled:        { label: 'Cancelled',        color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
}
const PRIORITY_META = {
  stat:    { label: '🚨 STAT',    color: '#dc2626', bg: 'rgba(220,38,38,0.1)' },
  urgent:  { label: '⚡ Urgent',  color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  routine: { label: 'Routine',    color: '#6b7280', bg: 'rgba(107,114,128,0.1)' },
}

export default function LabDashboard() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [addingResultReq, setAddingResultReq] = useState(null)
  const [deletingReq, setDeletingReq] = useState(null)
  const [expandedRow, setExpandedRow] = useState(null)

  const { data: labRequests, isLoading, isFetching, refetch } = useGetLabRequestsQuery(
    { search, status: statusFilter || undefined, page },
    { pollingInterval: 5000 }
  )
  const [updateLabStatus, { isLoading: isUpdating }] = useUpdateLabStatusMutation()
  const [addLabResult, { isLoading: isAddingResult }] = useAddLabResultMutation()
  const [deleteLabRequest, { isLoading: isDeleting }] = useDeleteLabRequestMutation()

  const requests = labRequests?.results || labRequests || []
  const totalPages = labRequests?.total_pages || 1

  const handleStatusUpdate = async (reqId, newStatus) => {
    try {
      await updateLabStatus({ id: reqId, status: newStatus }).unwrap()
      toast.success(`Status updated to "${STATUS_META[newStatus]?.label || newStatus}"`)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to update status')
    }
  }

  const handleResultSubmit = async (e) => {
    e.preventDefault()
    if (!addingResultReq) return
    const fd = new FormData(e.target)
    const payload = {
      id: addingResultReq.id,
      value: fd.get('value'),
      unit: fd.get('unit') || '',
      reference_range: fd.get('reference_range') || '',
      interpretation: fd.get('interpretation') || '',
      is_abnormal: fd.get('is_abnormal') === 'on',
    }
    if (!payload.value) { toast.error('Result value is required'); return }
    try {
      await addLabResult(payload).unwrap()
      toast.success('✅ Lab result saved! Reception notified — patient is Ready to Print.')
      setAddingResultReq(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to save result')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingReq) return
    try {
      await deleteLabRequest(deletingReq.id).unwrap()
      toast.success('Lab request cancelled.')
      setDeletingReq(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to cancel')
    }
  }

  const handlePrintLabReport = async (reqId) => {
    try {
      toast.loading('Generating Lab PDF Report...', { id: 'lab_pdf' })
      const res = await authFetch(`/api/v1/reports/lab/${reqId || 'demo'}/pdf/`)
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('Lab PDF report opened for printing!', { id: 'lab_pdf' })
      } else {
        toast.error('Could not generate Lab PDF', { id: 'lab_pdf' })
      }
    } catch {
      toast.error('Network error fetching Lab PDF', { id: 'lab_pdf' })
    }
  }

  const StatusBadge = ({ status }) => {
    const m = STATUS_META[status] || { label: status, color: '#6b7280', bg: 'rgba(107,114,128,0.1)' }
    return <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', background: m.bg, color: m.color, whiteSpace: 'nowrap' }}>{m.label}</span>
  }

  const PriorityBadge = ({ priority }) => {
    const m = PRIORITY_META[priority] || PRIORITY_META.routine
    return <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '20px', background: m.bg, color: m.color }}>{m.label}</span>
  }

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'pending').length,
    inProgress: requests.filter(r => r.status === 'in_progress').length,
    completed: requests.filter(r => r.status === 'completed').length,
  }

  const labVolumeData = [
    { day: 'Mon', count: 18 },
    { day: 'Tue', count: 24 },
    { day: 'Wed', count: 32 },
    { day: 'Thu', count: 28 },
    { day: 'Fri', count: 35 },
    { day: 'Sat', count: 22 },
    { day: 'Sun', count: 14 },
  ]

  return (
    <DashboardLayout title="Laboratory Management">
      {/* Header Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #064e3b 0%, #065f46 50%, #047857 100%)',
        color: '#fff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(6,78,59,0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, opacity: 0.75, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            🧪 Laboratory Diagnostics Workstation
          </div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Lab Test Requests & Processing
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.85 }}>
            <strong>{stats.pending}</strong> pending • <strong>{stats.inProgress}</strong> in progress • <strong>{stats.completed}</strong> completed
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/reports/lab')} style={{ background: '#ffffff', color: '#047857', border: 'none' }}>
            <FileCheck size={14} /> Diagnostic Report Details
          </button>
        </div>
      </div>

      {/* CLICKABLE KPI SUMMARY CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <ClickableStatCard
          title="Total Requests Today"
          value={stats.total}
          subtext="Incoming diagnostic requests"
          trend={{ text: 'Live queue', type: 'up' }}
          icon={FlaskConical}
          color="teal"
          onClick={() => { setStatusFilter(''); setPage(1); }}
          badge="All Requests"
        />
        <ClickableStatCard
          title="Pending Processing"
          value={stats.pending}
          subtext="Awaiting sample collection"
          trend={{ text: 'Pending queue', type: 'down' }}
          icon={Clock}
          color="amber"
          onClick={() => { setStatusFilter('pending'); setPage(1); }}
          badge="Pending"
        />
        <ClickableStatCard
          title="Tests In Progress"
          value={stats.inProgress}
          subtext="Undergoing laboratory testing"
          trend={{ text: 'Testing', type: 'up' }}
          icon={Activity}
          color="blue"
          onClick={() => { setStatusFilter('in_progress'); setPage(1); }}
          badge="In Progress"
        />
        <ClickableStatCard
          title="Completed Reports"
          value={stats.completed}
          subtext="Verified lab results saved"
          trend={{ text: 'Finished', type: 'up' }}
          icon={CheckCircle2}
          color="green"
          onClick={() => { setStatusFilter('completed'); setPage(1); }}
          badge="Completed"
        />
        <ClickableStatCard
          title="Lab Analytics Report"
          value="Analytics"
          subtext="View tests breakdown & stats"
          trend={{ text: 'Detailed Report', type: 'up' }}
          icon={FileText}
          color="purple"
          link="/reports/lab"
          badge="Report Page"
        />
      </div>

      {/* QUEUE & LAB VOLUME CHART GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Requests Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem' }}>Incoming Test Requests</h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>Auto-refreshes every 5s — live from Doctor Portal</span>
          </div>

          {/* Search & Filter */}
          <div style={{ padding: '0.75rem 1.25rem', background: 'var(--color-bg-primary)', borderBottom: '1px solid var(--color-border)', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: 200, border: '1px solid var(--color-border)', borderRadius: '8px', padding: '0.35rem 0.75rem', background: '#ffffff' }}>
              <Search size={14} color="var(--color-text-muted)" />
              <input
                placeholder="Search patient name, MRN..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
                style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: '0.82rem', color: 'var(--color-text-primary)' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {[
                { key: '', label: 'All' },
                { key: 'pending', label: 'Pending' },
                { key: 'in_progress', label: 'In Progress' },
                { key: 'completed', label: 'Completed' },
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => { setStatusFilter(f.key); setPage(1) }}
                  style={{
                    padding: '0.3rem 0.75rem', borderRadius: '14px', border: '1px solid',
                    fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
                    borderColor: statusFilter === f.key ? '#047857' : 'var(--color-border)',
                    background: statusFilter === f.key ? '#047857' : 'transparent',
                    color: statusFilter === f.key ? '#fff' : 'var(--color-text-secondary)',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {isLoading || isFetching ? (
            <div style={{ padding: '3rem', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto 1rem' }} /><p className="text-muted">Loading lab requests...</p></div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ background: 'var(--color-bg-primary)', borderBottom: '1px solid var(--color-border)' }}>
                    {['Req ID', 'Patient', 'Tests Ordered', 'Priority', 'Status', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {requests.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                      No lab requests match filter.
                    </td></tr>
                  ) : requests.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--color-border)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--color-bg-secondary)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ fontFamily: 'monospace', color: '#047857', fontWeight: 700, fontSize: '0.82rem' }}>LAB-{r.id}</span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 700 }}>{r.patient_name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>MRN: {r.patient_mrn}</div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 500, fontSize: '0.82rem', maxWidth: 180 }}>
                          {(r.test_names || r.items?.map(i => i.test_name) || ['Lab Diagnostic']).join(', ')}
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px' }}><PriorityBadge priority={r.priority} /></td>
                      <td style={{ padding: '10px 14px' }}><StatusBadge status={r.status} /></td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          {r.status === 'pending' && (
                            <button
                              className="btn btn-sm"
                              onClick={() => handleStatusUpdate(r.id, 'in_progress')}
                              disabled={isUpdating}
                              style={{ background: '#047857', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '4px 10px', fontSize: '0.78rem', borderRadius: '8px', cursor: 'pointer' }}
                            >
                              <Play size={12} /> Start
                            </button>
                          )}
                          {r.status === 'in_progress' && (
                            <button
                              className="btn btn-sm"
                              onClick={() => setAddingResultReq(r)}
                              style={{ background: '#4338ca', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '4px 10px', fontSize: '0.78rem', borderRadius: '8px', cursor: 'pointer' }}
                            >
                              <FileText size={12} /> Enter Result
                            </button>
                          )}
                          {r.status === 'completed' && (
                            <div style={{ display: 'flex', gap: '0.3rem' }}>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => setAddingResultReq(r)}
                                style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', padding: '4px 8px' }}
                              >
                                ✏️ Edit
                              </button>
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handlePrintLabReport(r.id)}
                                style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', padding: '4px 8px', background: '#0284c7', borderColor: '#0284c7' }}
                                title="Print Formatted PDF Report"
                              >
                                <Printer size={13} /> Print PDF
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Lab Processing Volume Bar Chart */}
        <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header" style={{ marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <FlaskConical size={18} color="#047857" />
              <h3 className="card-title" style={{ fontSize: '0.95rem' }}>Weekly Test Processing Volume</h3>
            </div>
          </div>
          <div style={{ flex: 1, minHeight: 200 }}>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={labVolumeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
                <Tooltip formatter={(v) => [`${v} Tests`, 'Volume']} />
                <Bar dataKey="count" name="Tests Processed" fill="#14b8a6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ENTER RESULT MODAL */}
      {addingResultReq && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(10,15,30,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: 560, padding: 0 }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, #064e3b, #047857)', borderRadius: '12px 12px 0 0' }}>
              <div>
                <h3 style={{ color: '#fff', margin: 0, fontWeight: 800 }}>🧪 Enter Lab Result</h3>
                <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                  LAB-{addingResultReq.id} • {addingResultReq.patient_name} ({addingResultReq.patient_mrn})
                </div>
              </div>
              <button onClick={() => setAddingResultReq(null)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#fff' }}><X size={18} /></button>
            </div>
            <form onSubmit={handleResultSubmit} style={{ padding: '1.5rem' }}>
              <div style={{ padding: '0.6rem 1rem', background: 'var(--color-bg-secondary)', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.82rem' }}>
                <strong>Tests:</strong> {(addingResultReq.test_names || ['Lab Diagnostic']).join(', ')}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Measured Value *</label>
                  <input name="value" className="form-control" placeholder="e.g. 14.5, Negative, 120" required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Unit</label>
                  <input name="unit" className="form-control" placeholder="e.g. g/dL, mg/dL, %" />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label className="form-label">Normal Reference Range</label>
                <input name="reference_range" className="form-control" placeholder="e.g. 13.5 - 17.5 g/dL" />
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label className="form-label">Interpretation / Technician Notes</label>
                <textarea name="interpretation" className="form-control" rows={2} placeholder="Normal morphology, no abnormal cells detected..." />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem', background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', marginBottom: '1.25rem' }}>
                <input type="checkbox" id="is_abnormal" name="is_abnormal" />
                <label htmlFor="is_abnormal" style={{ fontSize: '0.85rem', fontWeight: 600, color: '#dc2626', cursor: 'pointer', margin: 0 }}>
                  ⚠️ Flag as Critical / Abnormal Value
                </label>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setAddingResultReq(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isAddingResult}
                  style={{ background: '#047857', border: 'none', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <CheckCircle2 size={15} />
                  {isAddingResult ? 'Saving...' : 'Save & Mark Completed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
