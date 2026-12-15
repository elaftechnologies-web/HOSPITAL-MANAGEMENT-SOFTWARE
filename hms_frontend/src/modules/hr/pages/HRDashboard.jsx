import { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import ClickableStatCard from '../../../shared/components/dashboard/ClickableStatCard'
import {
  useGetPayrollsQuery,
  useCreatePayrollMutation,
  useMarkPayrollPaidMutation,
  useDeletePayrollMutation,
  useGetAttendancesQuery,
  useMarkAttendanceMutation
} from '../services/hrApi'
import { useGetStaffQuery } from '../../staff/services/staffApi'
import toast from 'react-hot-toast'
import {
  Users,
  Plus,
  Search,
  X,
  DollarSign,
  Printer,
  CheckCircle2,
  Calendar,
  Clock,
  UserCheck,
  AlertTriangle,
  FileText
} from 'lucide-react'

export default function HRDashboard() {
  const [activeTab, setActiveTab] = useState('payroll') // 'payroll' or 'attendance'
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)

  // Modals state
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [showAttendanceModal, setShowAttendanceModal] = useState(false)
  const [printingPayslip, setPrintingPayslip] = useState(null)

  // Form math for Payroll Modal
  const [basicSalary, setBasicSalary] = useState(120000)
  const [allowances, setAllowances] = useState(15000)
  const [deductions, setDeductions] = useState(5000)
  const netSalaryMath = Math.max(0, (basicSalary + allowances) - deductions)

  // API Queries & Mutations
  const { data: staffList } = useGetStaffQuery({ page: 1 })
  const { data: payrollsData, isLoading: isPayrollLoading, isFetching } = useGetPayrollsQuery({
    search,
    status: statusFilter || undefined,
    page
  })
  const { data: attendancesData, isLoading: isAttendanceLoading } = useGetAttendancesQuery()

  const [createPayroll, { isLoading: isGenerating }] = useCreatePayrollMutation()
  const [markPayrollPaid] = useMarkPayrollPaidMutation()
  const [markAttendance, { isLoading: isMarking }] = useMarkAttendanceMutation()

  const handleGenerateSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const staffId = fd.get('staff')

    if (!staffId) {
      toast.error('Select a staff member')
      return
    }

    const payload = {
      staff: staffId,
      month: parseInt(fd.get('month')) || new Date().getMonth() + 1,
      year: parseInt(fd.get('year')) || new Date().getFullYear(),
      basic_salary: basicSalary,
      total_allowances: allowances,
      total_deductions: deductions,
    }

    try {
      const res = await createPayroll(payload).unwrap()
      toast.success(`Payroll generated for ${res.staff_name || 'Staff'}! Net Salary: PKR ${netSalaryMath.toLocaleString()}`)
      setShowGenerateModal(false)
    } catch (err) {
      toast.error(err?.data?.detail || err?.data?.non_field_errors?.[0] || 'Failed to generate payroll')
    }
  }

  const handleMarkPaidConfirm = async (payrollId) => {
    try {
      await markPayrollPaid({ id: payrollId }).unwrap()
      toast.success('Salary payroll marked as PAID!')
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to update payment status')
    }
  }

  const handleAttendanceSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      staff: fd.get('staff'),
      date: fd.get('date'),
      status: fd.get('status'),
      notes: fd.get('notes') || '',
    }

    try {
      await markAttendance(payload).unwrap()
      toast.success('Attendance recorded successfully!')
      setShowAttendanceModal(false)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to record attendance')
    }
  }

  const getStatusBadge = (s) => {
    switch (s) {
      case 'paid': return <span className="badge badge-success">Paid</span>
      case 'approved': return <span className="badge badge-info">Approved</span>
      default: return <span className="badge badge-warning">Draft</span>
    }
  }

  return (
    <DashboardLayout title="HR & Payroll Management">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            HR & Payroll Management
          </h1>
          <p className="text-muted text-sm">
            {payrollsData?.count || 0} monthly payroll records
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => setShowAttendanceModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <UserCheck size={18} /> Mark Attendance
          </button>
          <button className="btn btn-primary" onClick={() => setShowGenerateModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Plus size={18} /> Generate Monthly Payroll
          </button>
        </div>
      </div>

      {/* KPI Stat Cards — Clickable */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        <ClickableStatCard
          title="Total Staff Members"
          value={staffList?.count || staffList?.length || 0}
          subtext="Active employees on payroll"
          trend={{ text: 'Active Roster', type: 'up' }}
          icon={Users}
          color="indigo"
          onClick={() => setActiveTab('attendance')}
          badge="Hospital Staff"
        />
        <ClickableStatCard
          title="Payroll Records"
          value={payrollsData?.count || 0}
          subtext="Monthly processed salary sheets"
          trend={{ text: 'Salaries', type: 'up' }}
          icon={DollarSign}
          color="green"
          onClick={() => setActiveTab('payroll')}
          badge="Payroll"
        />
        <ClickableStatCard
          title="Staff Attendance Today"
          value={attendancesData?.length || 0}
          subtext="Checked in staff logs"
          trend={{ text: 'Logs', type: 'up' }}
          icon={UserCheck}
          color="blue"
          onClick={() => setActiveTab('attendance')}
          badge="Attendance"
        />
        <ClickableStatCard
          title="Staff Attendance Report"
          value="Reports"
          subtext="View attendance & duty roster stats"
          trend={{ text: 'Detailed Report', type: 'up' }}
          icon={FileText}
          color="purple"
          link="/reports/staff-attendance"
          badge="HR Report"
        />
      </div>

      {/* Navigation Sub-Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--color-border)', marginBottom: '1.5rem' }}>
        <button
          className={`btn ${activeTab === 'payroll' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('payroll')}
          style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <DollarSign size={16} /> Monthly Payrolls
        </button>
        <button
          className={`btn ${activeTab === 'attendance' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('attendance')}
          style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <Calendar size={16} /> Staff Attendance Logs ({attendancesData?.length || 0})
        </button>
      </div>

      {/* TAB 1: PAYROLL DIRECTORY */}
      {activeTab === 'payroll' && (
        <div>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <div className="search-bar" style={{ flex: 1, minWidth: 260 }}>
                <Search size={18} color="var(--color-text-muted)" />
                <input
                  placeholder="Search by staff member name or Employee ID..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
                {search && (
                  <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                    <X size={16} />
                  </button>
                )}
              </div>

              <select
                className="form-control"
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                style={{ width: 170 }}
              >
                <option value="">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>

          <div className="card" style={{ padding: 0 }}>
            {isPayrollLoading || isFetching ? (
              <div style={{ padding: '3rem', textAlign: 'center' }}>
                <div className="spinner" style={{ margin: '0 auto 1rem' }} />
                <p className="text-muted">Loading payroll records...</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Employee ID</th>
                      <th>Staff Member</th>
                      <th>Pay Period</th>
                      <th>Basic Salary</th>
                      <th>Allowances</th>
                      <th>Deductions</th>
                      <th>Net Salary</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrollsData?.results?.length === 0 ? (
                      <tr>
                        <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                          No payroll entries found matching criteria.
                        </td>
                      </tr>
                    ) : (
                      payrollsData?.results?.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <span style={{ fontFamily: 'monospace', color: 'var(--color-accent-primary)', fontSize: '0.85rem', fontWeight: 600 }}>
                              {p.employee_id}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{p.staff_name}</div>
                            <div className="text-xs text-muted">{p.department_name} • {p.role}</div>
                          </td>
                          <td>
                            <span className="badge badge-info">
                              {p.month}/{p.year}
                            </span>
                          </td>
                          <td className="text-sm">PKR {Number(p.basic_salary).toLocaleString()}</td>
                          <td className="text-sm text-muted">+ PKR {Number(p.total_allowances || 0).toLocaleString()}</td>
                          <td className="text-sm text-muted">- PKR {Number(p.total_deductions || 0).toLocaleString()}</td>
                          <td>
                            <strong style={{ fontSize: '1rem', color: 'var(--color-accent-primary)' }}>
                              PKR {Number(p.net_salary).toLocaleString()}
                            </strong>
                          </td>
                          <td>{getStatusBadge(p.status)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              {p.status !== 'paid' && (
                                <button
                                  className="btn btn-secondary btn-sm"
                                  title="Mark Salary Paid"
                                  onClick={() => handleMarkPaidConfirm(p.id)}
                                  style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                                >
                                  <CheckCircle2 size={14} /> Mark Paid
                                </button>
                              )}
                              <button
                                className="btn btn-ghost btn-sm"
                                title="Print Salary Slip"
                                onClick={() => setPrintingPayslip(p)}
                                style={{ padding: '6px' }}
                              >
                                <Printer size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {payrollsData && payrollsData.total_pages > 1 && (
              <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)' }}>
                <span className="text-sm text-muted">
                  Page {page} of {payrollsData.total_pages} — {payrollsData.count} payrolls
                </span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                    ← Prev
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= payrollsData.total_pages}>
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ATTENDANCE LOGS */}
      {activeTab === 'attendance' && (
        <div className="card" style={{ padding: 0 }}>
          {isAttendanceLoading ? (
            <div style={{ padding: '3rem', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Employee ID</th>
                    <th>Staff Member</th>
                    <th>Attendance Status</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {attendancesData?.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                        No attendance logs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    attendancesData?.map((att) => (
                      <tr key={att.id}>
                        <td className="text-sm text-muted">{att.date}</td>
                        <td style={{ fontFamily: 'monospace' }}>{att.employee_id}</td>
                        <td style={{ fontWeight: 600 }}>{att.staff_name}</td>
                        <td>
                          <span className={`badge ${att.status === 'present' ? 'badge-success' : att.status === 'absent' ? 'badge-danger' : 'badge-warning'}`}>
                            {att.status}
                          </span>
                        </td>
                        <td className="text-xs text-muted">{att.notes || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* GENERATE PAYROLL MODAL */}
      {showGenerateModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h3 className="card-title">Generate Staff Monthly Payroll</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowGenerateModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleGenerateSubmit}>
              <div className="modal-body">
                {/* REAL Staff Selector */}
                <div className="form-group">
                  <label className="form-label">Select Staff Member *</label>
                  <select className="form-control" name="staff" required defaultValue="">
                    <option value="" disabled>-- Select Staff Member --</option>
                    {staffList?.results?.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name} ({s.employee_id}) — {s.role || 'Staff'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Month *</label>
                    <select className="form-control" name="month" defaultValue={new Date().getMonth() + 1}>
                      {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
                        <option key={m} value={m}>Month {m}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Year *</label>
                    <input type="number" className="form-control" name="year" defaultValue={new Date().getFullYear()} required />
                  </div>
                </div>

                <div className="form-grid" style={{ marginTop: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Basic Salary (PKR) *</label>
                    <input
                      type="number"
                      step="1000"
                      className="form-control"
                      value={basicSalary}
                      onChange={(e) => setBasicSalary(parseFloat(e.target.value) || 0)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Total Allowances (PKR)</label>
                    <input
                      type="number"
                      step="500"
                      className="form-control"
                      value={allowances}
                      onChange={(e) => setAllowances(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Total Deductions (PKR)</label>
                    <input
                      type="number"
                      step="500"
                      className="form-control"
                      value={deductions}
                      onChange={(e) => setDeductions(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <div className="card" style={{ marginTop: '1rem', background: 'var(--color-bg-secondary)', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Calculated Net Salary Payable:</span>
                  <strong style={{ fontSize: '1.2rem', color: 'var(--color-accent-primary)' }}>
                    PKR {netSalaryMath.toLocaleString()}
                  </strong>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowGenerateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isGenerating}>
                  {isGenerating ? 'Generating...' : 'Generate Payroll'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MARK ATTENDANCE MODAL */}
      {showAttendanceModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3 className="card-title">Mark Daily Staff Attendance</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAttendanceModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAttendanceSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Select Staff Member *</label>
                  <select className="form-control" name="staff" required defaultValue="">
                    <option value="" disabled>-- Select Staff --</option>
                    {staffList?.results?.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name} ({s.employee_id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input type="date" className="form-control" name="date" defaultValue={new Date().toISOString().split('T')[0]} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Attendance Status *</label>
                  <select className="form-control" name="status" defaultValue="present">
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="leave">On Leave</option>
                    <option value="late">Late Arrival</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <input className="form-control" name="notes" placeholder="On duty / Approved sick leave..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowAttendanceModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isMarking}>
                  {isMarking ? 'Marking...' : 'Record Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE SALARY SLIP MODAL */}
      {printingPayslip && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h3 className="card-title">Staff Salary Payslip</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setPrintingPayslip(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ padding: '1.5rem', background: '#ffffff', color: '#0f172a', borderRadius: 'var(--radius-md)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #2563eb', paddingBottom: '1rem', marginBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#2563eb', margin: 0 }}>HMS SYSTEM</h2>
                  <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>Staff Monthly Salary Payslip</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: '1rem', fontFamily: 'monospace' }}>PERIOD: {printingPayslip.month}/{printingPayslip.year}</strong>
                </div>
              </div>

              <div style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                <div><strong>Staff Member:</strong> {printingPayslip.staff_name}</div>
                <div><strong>Employee ID:</strong> {printingPayslip.employee_id}</div>
                <div><strong>Department:</strong> {printingPayslip.department_name || 'General'}</div>
              </div>

              <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse', marginBottom: '1.5rem' }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                    <td style={{ padding: '6px 0' }}>Basic Monthly Salary</td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>PKR {Number(printingPayslip.basic_salary).toLocaleString()}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                    <td style={{ padding: '6px 0', color: '#16a34a' }}>Allowances (Medical / Transport)</td>
                    <td style={{ padding: '6px 0', textAlign: 'right', color: '#16a34a' }}>+ PKR {Number(printingPayslip.total_allowances || 0).toLocaleString()}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                    <td style={{ padding: '6px 0', color: '#dc2626' }}>Deductions (Tax / EOBI)</td>
                    <td style={{ padding: '6px 0', textAlign: 'right', color: '#dc2626' }}>- PKR {Number(printingPayslip.total_deductions || 0).toLocaleString()}</td>
                  </tr>
                  <tr style={{ borderTop: '2px solid #0f172a', fontWeight: 800, fontSize: '1.1rem' }}>
                    <td style={{ padding: '8px 0' }}>Net Salary Disbursed</td>
                    <td style={{ padding: '8px 0', textAlign: 'right', color: '#2563eb' }}>PKR {Number(printingPayslip.net_salary).toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setPrintingPayslip(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Printer size={16} /> Print Payslip
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
