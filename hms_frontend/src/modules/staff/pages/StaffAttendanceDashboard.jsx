import React, { useState, useEffect, useCallback } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import SearchBar from '../../../shared/components/common/SearchBar'
import QRTerminalScanner from '../components/QRTerminalScanner'
import StaffIDCardModal from '../components/StaffIDCardModal'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'
import {
  Calendar, Users, Clock, CheckCircle2, AlertTriangle, UserX,
  FileSpreadsheet, Filter, Plus, Edit, ShieldCheck, QrCode, Building2,
  Printer, Download, ShieldAlert, Sparkles, X
} from 'lucide-react'

import { usePermission } from '../../auth/hooks/usePermission'

export default function StaffAttendanceDashboard() {
  const { canCreate: canManualAttendance } = usePermission('attendance')
  const [activeTab, setActiveTab] = useState('kiosk') // 'kiosk' | 'table' | 'manual' | 'calendar'
  const [summary, setSummary] = useState(null)
  const [attendanceLogs, setAttendanceLogs] = useState([])
  const [staffList, setStaffList] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(false)

  // Filters state
  const [search, setSearch] = useState('')
  const [selectedDept, setSelectedDept] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedStaffId, setSelectedStaffId] = useState('')

  // Modals
  const [selectedStaffForCard, setSelectedStaffForCard] = useState(null)
  const [showManualModal, setShowManualModal] = useState(false)

  // Fetch Attendance Today Summary Stats
  const fetchSummary = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/staff/attendance/summary/')
      if (res.ok) {
        const data = await res.json()
        setSummary(data)
      }
    } catch {
      // silent fail
    }
  }, [])

  // Fetch Staff List
  const fetchStaffList = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/staff/')
      if (res.ok) {
        const data = await res.json()
        setStaffList(Array.isArray(data) ? data : data.results || [])
      }
    } catch {
      // silent fail
    }
  }, [])

  // Fetch Departments
  const fetchDepartments = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/staff/departments/')
      if (res.ok) {
        const data = await res.json()
        setDepartments(Array.isArray(data) ? data : data.results || [])
      }
    } catch {
      // silent fail
    }
  }, [])

  // Fetch Attendance Logs Table
  const fetchAttendanceLogs = useCallback(async () => {
    setLoading(true)
    try {
      const query = new URLSearchParams({
        search,
        department_id: selectedDept,
        status: selectedStatus,
        date: selectedDate,
        staff_id: selectedStaffId
      }).toString()

      const res = await authFetch(`/api/v1/staff/attendance/?${query}`)
      if (res.ok) {
        const data = await res.json()
        setAttendanceLogs(data.results || [])
      }
    } catch {
      toast.error('Error loading attendance records')
    } finally {
      setLoading(false)
    }
  }, [search, selectedDept, selectedStatus, selectedDate, selectedStaffId])

  useEffect(() => {
    fetchSummary()
    fetchStaffList()
    fetchDepartments()
  }, [fetchSummary, fetchStaffList, fetchDepartments])

  useEffect(() => {
    if (activeTab === 'table' || activeTab === 'calendar') {
      fetchAttendanceLogs()
    }
  }, [activeTab, fetchAttendanceLogs])

  // HR Manual Override Submit
  const handleManualOverrideSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      staff_id: fd.get('staff_id'),
      date: fd.get('date'),
      status: fd.get('status'),
      check_in: fd.get('check_in'),
      check_out: fd.get('check_out'),
      notes: fd.get('notes')
    }

    if (!payload.notes || !payload.notes.trim()) {
      toast.error('A reason/note is required for manual attendance override')
      return
    }

    try {
      const res = await authFetch('/api/v1/staff/attendance/manual-override/', {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || 'Manual attendance updated!')
        setShowManualModal(false)
        fetchSummary()
        fetchAttendanceLogs()
      } else {
        toast.error(data.error || 'Failed to record manual attendance')
      }
    } catch {
      toast.error('Network error during manual override')
    }
  }

  // Export CSV
  const handleExportCSV = () => {
    const csvRows = [
      ['Date', 'Employee ID', 'Staff Name', 'Department', 'Designation', 'Check In', 'Check Out', 'Hours Worked', 'Status', 'Method', 'Override Notes']
    ]

    attendanceLogs.forEach(r => {
      csvRows.push([
        r.date, r.employee_id, `"${r.staff_name}"`, `"${r.department}"`, `"${r.designation}"`,
        r.check_in || 'N/A', r.check_out || 'N/A', r.hours_worked, r.status, r.method, `"${r.notes || ''}"`
      ])
    })

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map(e => e.join(',')).join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Staff_Attendance_Report_${new Date().toISOString().slice(0,10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <DashboardLayout title="Staff Attendance & Smart ID Card Management">
      <div style={{ maxWidth: '100%', margin: '0 auto' }}>
        
        {/* Banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
            color: '#ffffff', borderRadius: '16px', padding: '1.5rem 1.75rem',
            marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
            alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
            boxShadow: '0 10px 30px rgba(15, 23, 42, 0.25)'
          }}
        >
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#60a5fa', marginBottom: '0.3rem' }}>
              🛡️ HR & Operations Module • QR Attendance System
            </div>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0 0 0.3rem' }}>
              Staff Attendance & Smart ID Cards
            </h1>
            <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
              Real-time server-verified QR terminal scanning, HR manual overrides, and printable smart ID cards.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {canManualAttendance && (
              <button
                onClick={() => setShowManualModal(true)}
                style={{
                  background: '#ffffff', color: '#0f172a', border: 'none',
                  borderRadius: '10px', padding: '0.7rem 1.2rem', fontWeight: 800,
                  fontSize: '0.88rem', cursor: 'pointer', display: 'flex',
                  alignItems: 'center', gap: '6px'
                }}
              >
                <Plus size={16} /> Manual Attendance Entry
              </button>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Active Staff</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f172a', marginTop: 2 }}>{summary?.total_staff || staffList.length || 0}</div>
          </div>
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#16a34a', textTransform: 'uppercase' }}>Present Today</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#16a34a', marginTop: 2 }}>{summary?.present_count || 0}</div>
          </div>
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#d97706', textTransform: 'uppercase' }}>Late Arrivals</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#d97706', marginTop: 2 }}>{summary?.late_count || 0}</div>
          </div>
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase' }}>On Leave</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#2563eb', marginTop: 2 }}>{summary?.leave_count || 0}</div>
          </div>
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#ef4444', textTransform: 'uppercase' }}>Absent Today</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#ef4444', marginTop: 2 }}>{summary?.absent_count || 0}</div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveTab('kiosk')}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none',
              background: activeTab === 'kiosk' ? '#1e293b' : 'transparent',
              color: activeTab === 'kiosk' ? '#ffffff' : '#64748b',
              fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '6px'
            }}
          >
            <QrCode size={16} /> QR Entrance Scanner Kiosk
          </button>

          <button
            onClick={() => setActiveTab('table')}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none',
              background: activeTab === 'table' ? '#1e293b' : 'transparent',
              color: activeTab === 'table' ? '#ffffff' : '#64748b',
              fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '6px'
            }}
          >
            <Users size={16} /> Attendance Table & Audit Trail
          </button>

          <button
            onClick={() => setActiveTab('cards')}
            style={{
              padding: '8px 16px', borderRadius: '8px', border: 'none',
              background: activeTab === 'cards' ? '#1e293b' : 'transparent',
              color: activeTab === 'cards' ? '#ffffff' : '#64748b',
              fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '6px'
            }}
          >
            <Printer size={16} /> Printable Staff ID Cards ({staffList.length})
          </button>
        </div>

        {/* TAB 1: QR KIOSK SCANNER */}
        {activeTab === 'kiosk' && (
          <QRTerminalScanner
            staffList={staffList}
            onAttendanceRecorded={() => {
              fetchSummary()
            }}
          />
        )}

        {/* TAB 2: ATTENDANCE AUDIT LOG TABLE */}
        {activeTab === 'table' && (
          <div>
            {/* Filter Bar */}
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', marginBottom: '1.25rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 240 }}>
                <SearchBar
                  placeholder="Search staff name or employee ID..."
                  value={search}
                  onChange={setSearch}
                  loading={loading}
                />
              </div>

              <select
                className="form-control"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                style={{ width: 170 }}
              >
                <option value="">All Departments</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>

              <select
                className="form-control"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                style={{ width: 140 }}
              >
                <option value="">All Statuses</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
                <option value="on_leave">On Leave</option>
              </select>

              <input
                type="date"
                className="form-control"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                style={{ width: 150 }}
              />

              <button onClick={handleExportCSV} className="btn btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Download size={15} /> Export CSV
              </button>
            </div>

            {/* Attendance Table */}
            <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                    <th style={{ padding: '12px 16px' }}>Date</th>
                    <th style={{ padding: '12px 16px' }}>Staff Name</th>
                    <th style={{ padding: '12px 16px' }}>Department</th>
                    <th style={{ padding: '12px 16px' }}>Check In</th>
                    <th style={{ padding: '12px 16px' }}>Check Out</th>
                    <th style={{ padding: '12px 16px' }}>Hours</th>
                    <th style={{ padding: '12px 16px' }}>Status</th>
                    <th style={{ padding: '12px 16px' }}>Method</th>
                    <th style={{ padding: '12px 16px' }}>Notes / Override Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceLogs.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                        No attendance records match your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    attendanceLogs.map(log => (
                      <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{log.date}</td>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ fontWeight: 800, color: '#0f172a' }}>{log.staff_name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{log.employee_id} • {log.designation}</div>
                        </td>
                        <td style={{ padding: '12px 16px', color: '#334155' }}>{log.department}</td>
                        <td style={{ padding: '12px 16px', color: '#16a34a', fontWeight: 700 }}>{log.check_in || '--:--'}</td>
                        <td style={{ padding: '12px 16px', color: '#dc2626', fontWeight: 700 }}>{log.check_out || '--:--'}</td>
                        <td style={{ padding: '12px 16px', fontWeight: 800 }}>{log.hours_worked} hrs</td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{
                            padding: '3px 8px', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 800,
                            background: log.status === 'present' ? '#dcfce7' : log.status === 'late' ? '#fef3c7' : '#fef2f2',
                            color: log.status === 'present' ? '#15803d' : log.status === 'late' ? '#b45309' : '#dc2626'
                          }}>
                            {log.status.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{
                            padding: '2px 6px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 800,
                            background: log.method === 'qr_scan' ? '#e0f2fe' : '#f1f5f9',
                            color: log.method === 'qr_scan' ? '#0369a1' : '#475569'
                          }}>
                            {log.method === 'qr_scan' ? '⚡ QR Scan' : '✍️ Manual'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8rem' }}>
                          {log.notes || '—'}
                          {log.recorded_by_name && <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>By: {log.recorded_by_name}</div>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: PRINTABLE STAFF ID CARDS */}
        {activeTab === 'cards' && (
          <div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: '0 0 0.5rem', fontWeight: 800, color: '#0f172a' }}>
                Staff Smart ID Card Directory
              </h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                Select any staff member below to view, download vector PDF, or print their official QR-verified ID card.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
              {staffList.map(s => (
                <div
                  key={s.id}
                  style={{
                    background: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0',
                    padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', display: 'flex',
                    flexDirection: 'column', justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#2563eb' }}>ID: {s.employee_id}</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
                      {s.user?.full_name || s.name}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.75rem' }}>
                      {s.designation?.replace('_', ' ').toUpperCase()} • {s.department?.name || 'General'}
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedStaffForCard(s)}
                    style={{
                      width: '100%', padding: '8px', borderRadius: '8px', border: 'none',
                      background: 'linear-gradient(135deg, #0f172a, #1e293b)', color: '#ffffff',
                      fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                    }}
                  >
                    <QrCode size={16} /> View & Print ID Card
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODAL 1: HR MANUAL OVERRIDE */}
        {showManualModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '480px', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a' }}>HR Manual Attendance Override</h3>
                <button onClick={() => setShowManualModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}><X size={20} /></button>
              </div>

              <form onSubmit={handleManualOverrideSubmit}>
                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Select Staff Member *</label>
                  <select name="staff_id" className="form-control" required defaultValue="">
                    <option value="" disabled>-- Select Staff --</option>
                    {staffList.map(s => (
                      <option key={s.id} value={s.id}>{s.user?.full_name || s.name} ({s.employee_id})</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Date *</label>
                    <input type="date" name="date" className="form-control" defaultValue={new Date().toISOString().slice(0,10)} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Status *</label>
                    <select name="status" className="form-control" defaultValue="present">
                      <option value="present">Present</option>
                      <option value="late">Late</option>
                      <option value="absent">Absent</option>
                      <option value="on_leave">On Leave</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Check In Time</label>
                    <input type="time" name="check_in" className="form-control" defaultValue="09:00" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Check Out Time</label>
                    <input type="time" name="check_out" className="form-control" defaultValue="17:00" />
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>
                    Override Reason / Note (Mandatory for HR Audit) *
                  </label>
                  <textarea name="notes" className="form-control" placeholder="e.g. Scanner malfunction / Forgotten check-in scan" required rows={3} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowManualModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save Manual Override</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: STAFF ID CARD MODAL */}
        {selectedStaffForCard && (
          <StaffIDCardModal
            staff={selectedStaffForCard}
            onClose={() => setSelectedStaffForCard(null)}
            onRefresh={() => {
              fetchStaffList()
            }}
          />
        )}

      </div>
    </DashboardLayout>
  )
}
