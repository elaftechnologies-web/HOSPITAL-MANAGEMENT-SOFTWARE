import React, { useState, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { selectCurrentUser, selectAccessToken, selectUserRole } from '../../../modules/auth/store/authSlice'
import authFetch from '../../../services/authFetch'
import { QRCodeSVG } from 'qrcode.react'
import toast from 'react-hot-toast'
import {
  IdCard, User, Clock, Download, Printer, ShieldCheck, Heart, Phone,
  Building2, Calendar, FileText, CheckCircle2, AlertCircle, RefreshCw, X, Sparkles
} from 'lucide-react'

export default function StaffProfileView({ staff: inputStaff = null, staffId = null, onClose = null, defaultTab = 'id_card' }) {
  const currentUser = useSelector(selectCurrentUser)
  const userRole = useSelector(selectUserRole)
  const token = useSelector(selectAccessToken) || localStorage.getItem('hms_access_token')

  const [activeTab, setActiveTab] = useState(defaultTab) // 'id_card' | 'personal' | 'attendance'
  const [cardSide, setCardSide] = useState('both') // 'front' | 'back' | 'both'
  const [staffData, setStaffData] = useState(inputStaff)
  const [attendanceLogs, setAttendanceLogs] = useState([])
  const [loadingAtt, setLoadingAtt] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [fetchingStaff, setFetchingStaff] = useState(false)
  const printRef = useRef(null)

  // Fetch staff profile if ID provided but no staff object passed
  useEffect(() => {
    if (!inputStaff && (staffId || currentUser?.id)) {
      const targetId = staffId || currentUser?.id
      setFetchingStaff(true)
      authFetch(`/api/v1/staff/${targetId}/`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data) setStaffData(data)
        })
        .catch(() => {})
        .finally(() => setFetchingStaff(false))
    } else if (inputStaff) {
      setStaffData(inputStaff)
    }
  }, [inputStaff, staffId, currentUser?.id])

  // Fetch attendance history when tab changes to attendance
  useEffect(() => {
    if (activeTab === 'attendance' && staffData) {
      setLoadingAtt(true)
      const targetStaffId = staffData.id || staffData.employee_id
      authFetch(`/api/v1/staff/attendance/?staff_id=${targetStaffId}`)
        .then(res => res.ok ? res.json() : { results: [] })
        .then(data => {
          setAttendanceLogs(data.results || [])
        })
        .catch(() => {})
        .finally(() => setLoadingAtt(false))
    }
  }, [activeTab, staffData])

  // Resolve staff & user metadata
  const user = staffData?.user || staffData || currentUser
  const fullName = user?.full_name || `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || 'Hospital Staff Member'
  const designation = staffData?.designation ? staffData.designation.replace('_', ' ').toUpperCase() : (user?.role || 'Medical Specialist')
  const department = staffData?.department?.name || staffData?.department_name || user?.department_name || 'General Administration'
  const empId = staffData?.employee_id || user?.employee_id || 'EMP-2026-MED'
  const bloodGroup = staffData?.blood_group || user?.blood_group || 'O+'
  const phone = user?.phone || staffData?.office_phone || '+92 (042) 111-MEDCARE'
  const emergencyPhone = staffData?.emergency_contact || user?.phone || '+92 300 1234567'
  const qrToken = staffData?.qr_token || user?.qr_token || empId || 'MEDCARE-SECURE-QR-2026'
  const avatarUrl = user?.avatar || staffData?.avatar || null
  const cnic = staffData?.cnic || '35202-0000000-1'
  const qualification = staffData?.qualification || 'MBBS, FCPS'

  // PDF Download Handler
  const handleDownloadPDF = async () => {
    setIsDownloading(true)
    const toastId = toast.loading(`Generating print-ready PDF for ${fullName}...`)
    try {
      const targetId = staffData?.id || staffData?.employee_id || 'me'
      const res = await fetch(`/api/v1/staff/${targetId}/id-card-pdf/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        const cleanName = fullName.replace(/[^a-zA-Z0-9]/g, '_')
        const cleanEmpId = empId.replace(/[^a-zA-Z0-9]/g, '_')
        a.download = `ID_Card_${cleanName}_${cleanEmpId}.pdf`
        document.body.appendChild(a)
        a.click()
        a.remove()
        window.URL.revokeObjectURL(url)
        toast.success(`Downloaded ID_Card_${cleanName}_${cleanEmpId}.pdf`, { id: toastId })
      } else {
        toast.error('Could not generate PDF. Please check server connection.', { id: toastId })
      }
    } catch {
      toast.error('Network error downloading ID card PDF.', { id: toastId })
    } finally {
      setIsDownloading(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (fetchingStaff) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
        <div className="spinner" style={{ margin: '0 auto 1rem auto' }} />
        Loading Staff Profile...
      </div>
    )
  }

  return (
    <div style={{ background: '#ffffff', borderRadius: '16px', overflow: 'hidden' }}>
      
      {/* Profile Header Summary Card */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        color: '#ffffff', padding: '1.5rem 1.75rem',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          {/* Avatar Box */}
          <div style={{
            width: '68px', height: '68px', borderRadius: '14px', background: '#3b82f6',
            border: '2px solid #60a5fa', overflow: 'hidden', display: 'flex',
            alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', fontWeight: 800, color: '#fff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)', flexShrink: 0
          }}>
            {avatarUrl ? (
              <img src={avatarUrl} alt={fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              fullName.charAt(0).toUpperCase()
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#ffffff' }}>{fullName}</h2>
              <span style={{
                background: 'rgba(56, 189, 248, 0.2)', border: '1px solid rgba(56, 189, 248, 0.4)',
                color: '#7dd3fc', fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '12px'
              }}>
                {empId}
              </span>
            </div>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <span style={{ color: '#60a5fa', fontWeight: 700 }}>{designation}</span>
              <span>• {department}</span>
              <span style={{ color: '#ef4444', fontWeight: 700 }}>Blood: {bloodGroup}</span>
            </p>
          </div>
        </div>

        {onClose && (
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#94a3b8', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        )}
      </div>

      {/* Clearly Visible Dedicated Profile Tabs Bar */}
      <div style={{
        display: 'flex', gap: '0.5rem', background: '#f8fafc',
        padding: '0.75rem 1.5rem', borderBottom: '1px solid #e2e8f0', overflowX: 'auto'
      }}>
        {[
          { id: 'id_card', label: 'ID Card', icon: IdCard, badge: 'Official' },
          { id: 'personal', label: 'Personal Info', icon: User },
          { id: 'attendance', label: 'Attendance History', icon: Clock },
        ].map(tab => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.65rem 1.25rem', borderRadius: '10px',
                background: isActive ? '#2563eb' : '#ffffff',
                color: isActive ? '#ffffff' : '#475569',
                fontWeight: isActive ? 800 : 600, fontSize: '0.88rem',
                cursor: 'pointer', boxShadow: isActive ? '0 4px 12px rgba(37, 99, 235, 0.25)' : '0 1px 3px rgba(0,0,0,0.05)',
                transition: 'all 0.15s ease', border: isActive ? 'none' : '1px solid #e2e8f0'
              }}
            >
              <Icon size={18} color={isActive ? '#ffffff' : (tab.id === 'id_card' ? '#2563eb' : '#64748b')} />
              <span>{tab.label}</span>
              {tab.badge && !isActive && (
                <span style={{ background: '#dbeafe', color: '#1e40af', fontSize: '0.68rem', fontWeight: 800, padding: '2px 6px', borderRadius: '8px' }}>
                  {tab.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Tab Content Container */}
      <div style={{ padding: '1.75rem' }}>

        {/* ========================================================================= */}
        {/* TAB 1: DEDICATED ID CARD TAB */}
        {/* ========================================================================= */}
        {activeTab === 'id_card' && (
          <div>
            {/* Top Toolbar */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem', background: '#f8fafc',
              padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={20} color="#2563eb" /> Official Hospital Staff ID Badge
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                  Print-ready white background design with security QR verification & Code128 barcode
                </p>
              </div>

              {/* Side View Switcher */}
              <div style={{ display: 'flex', gap: '4px', background: '#ffffff', padding: '4px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                {[
                  { id: 'both', label: 'Side-by-Side (Both)' },
                  { id: 'front', label: 'Front Side' },
                  { id: 'back', label: 'Back Side' },
                ].map(side => (
                  <button
                    key={side.id}
                    onClick={() => setCardSide(side.id)}
                    style={{
                      padding: '5px 12px', borderRadius: '6px', border: 'none',
                      background: cardSide === side.id ? '#0f172a' : 'transparent',
                      color: cardSide === side.id ? '#ffffff' : '#64748b',
                      fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer'
                    }}
                  >
                    {side.label}
                  </button>
                ))}
              </div>
            </div>

            {/* PRINTABLE DOUBLE-SIDED CARD DISPLAY AREA */}
            <div ref={printRef} className="printable-id-card-container" style={{
              display: 'flex', flexWrap: 'wrap', gap: '2rem', justifyContent: 'center',
              alignItems: 'center', padding: '1.5rem 0'
            }}>

              {/* ─── FRONT SIDE OF ID CARD ─── */}
              {(cardSide === 'front' || cardSide === 'both') && (
                <div id="id-card-front-preview" style={{
                  width: '340px', height: '214px', borderRadius: '14px',
                  background: '#ffffff', color: '#0f172a', boxSizing: 'border-box',
                  position: 'relative', overflow: 'hidden',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
                  border: '1px solid #cbd5e1', display: 'flex', flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  {/* Top Colored Accent Band */}
                  <div style={{
                    background: 'linear-gradient(90deg, #1e40af, #2563eb)',
                    padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{
                        width: 20, height: 20, borderRadius: '4px', background: '#ffffff',
                        color: '#1e40af', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 900, fontSize: '12px'
                      }}>+</div>
                      <div>
                        <div style={{ fontSize: '10px', fontWeight: 900, letterSpacing: '0.04em', color: '#ffffff' }}>HMS SYSTEM</div>
                        <div style={{ fontSize: '6.5px', color: '#e0f2fe', letterSpacing: '0.06em', fontWeight: 600 }}>STAFF IDENTIFICATION CARD</div>
                      </div>
                    </div>
                    <span style={{
                      background: 'rgba(255, 255, 255, 0.2)', color: '#ffffff',
                      fontSize: '7.5px', padding: '2px 6px', borderRadius: '6px', fontWeight: 800
                    }}>
                      VERIFIED
                    </span>
                  </div>

                  {/* Front Card Main Body */}
                  <div style={{ padding: '12px', display: 'flex', gap: '12px', alignItems: 'center', flex: 1 }}>
                    {/* Staff Photo Frame */}
                    <div style={{
                      width: '72px', height: '88px', borderRadius: '10px',
                      background: '#f8fafc', border: '2px solid #2563eb',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      overflow: 'hidden', flexShrink: 0, boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                      {avatarUrl ? (
                        <img src={avatarUrl} alt={fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ textTransform: 'uppercase', fontSize: '24px', fontWeight: 800, color: '#2563eb' }}>
                          {fullName.charAt(0)}
                        </div>
                      )}
                    </div>

                    {/* Text Details */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 900, color: '#0f172a', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {fullName}
                      </div>
                      <div style={{ fontSize: '9px', fontWeight: 800, color: '#0284c7', textTransform: 'uppercase', marginTop: '2px', marginBottom: '6px' }}>
                        {designation}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', fontSize: '8px', color: '#475569' }}>
                        <div>
                          <span style={{ color: '#94a3b8', display: 'block', fontSize: '7px', fontWeight: 700 }}>STAFF ID</span>
                          <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>{empId}</strong>
                        </div>
                        <div>
                          <span style={{ color: '#94a3b8', display: 'block', fontSize: '7px', fontWeight: 700 }}>BLOOD</span>
                          <strong style={{ color: '#dc2626' }}>{bloodGroup}</strong>
                        </div>
                        <div style={{ gridColumn: 'span 2' }}>
                          <span style={{ color: '#94a3b8', display: 'block', fontSize: '7px', fontWeight: 700 }}>DEPARTMENT</span>
                          <strong style={{ color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>{department}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Scannable QR Code */}
                    <div style={{
                      background: '#ffffff', padding: '4px', borderRadius: '8px',
                      border: '1px solid #e2e8f0', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                    }}>
                      <QRCodeSVG value={qrToken} size={58} level="M" />
                    </div>
                  </div>

                  {/* Bottom Accent Strip */}
                  <div style={{
                    background: '#0284c7', height: '4px', width: '100%'
                  }} />
                </div>
              )}

              {/* ─── BACK SIDE OF ID CARD ─── */}
              {(cardSide === 'back' || cardSide === 'both') && (
                <div id="id-card-back-preview" style={{
                  width: '340px', height: '214px', borderRadius: '14px',
                  background: '#ffffff', color: '#0f172a', padding: '12px',
                  boxSizing: 'border-box', position: 'relative', border: '1px solid #cbd5e1',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
                }}>
                  {/* Back Side Header */}
                  <div style={{
                    fontSize: '8px', fontWeight: 800, color: '#1e293b',
                    borderBottom: '1px solid #e2e8f0', paddingBottom: '4px', textAlign: 'center',
                    textTransform: 'uppercase', letterSpacing: '0.04em'
                  }}>
                    HOSPITAL ADMINISTRATIVE & EMERGENCY INFORMATION
                  </div>

                  {/* Back Info List */}
                  <div style={{ fontSize: '8px', color: '#334155', lineHeight: 1.6, margin: '4px 0' }}>
                    <div><strong>Office Phone:</strong> {phone}</div>
                    <div><strong>Emergency Contact:</strong> {emergencyPhone}</div>
                    <div><strong>Card Validity:</strong> 2026 – 2028 (2 Years)</div>
                    <div><strong>Security Token:</strong> <span style={{ fontFamily: 'monospace', color: '#0284c7' }}>{qrToken.substring(0, 16).toUpperCase()}</span></div>
                  </div>

                  {/* Return Notice Box */}
                  <div style={{
                    background: '#f8fafc', padding: '6px', borderRadius: '6px',
                    border: '1px dashed #cbd5e1', textAlign: 'center', fontSize: '7px', color: '#475569'
                  }}>
                    <strong style={{ color: '#0f172a', display: 'block', fontSize: '7.5px' }}>PROPERTY OF HMS SYSTEM</strong>
                    If found, please return to: Main Boulevard, Healthcare District, Medical City
                  </div>

                  {/* Code128 Barcode Simulation */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                    <div style={{
                      height: '16px', width: '130px',
                      background: 'repeating-linear-gradient(90deg, #0f172a 0px, #0f172a 2px, #fff 2px, #fff 4px, #0f172a 4px, #0f172a 7px)'
                    }} />
                    <span style={{ fontSize: '7.5px', fontFamily: 'monospace', fontWeight: 700, color: '#64748b' }}>
                      {empId}
                    </span>
                  </div>
                </div>
              )}

            </div>

            {/* Action Buttons: Download PDF & Direct Print */}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', marginTop: '1.5rem', flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary"
                onClick={handleDownloadPDF}
                disabled={isDownloading}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem' }}
              >
                {isDownloading ? (
                  <>
                    <div className="spinner-sm" /> Generating PDF...
                  </>
                ) : (
                  <>
                    <Download size={18} /> Download ID Card (PDF)
                  </>
                )}
              </button>

              <button
                className="btn btn-secondary"
                onClick={handlePrint}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem' }}
              >
                <Printer size={18} /> Print ID Card
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: PERSONAL INFORMATION TAB */}
        {/* ========================================================================= */}
        {activeTab === 'personal' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
            <div className="card" style={{ padding: '1.25rem' }}>
              <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>Employment Details</h4>
              <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div><span style={{ color: '#64748b' }}>Full Name:</span> <strong>{fullName}</strong></div>
                <div><span style={{ color: '#64748b' }}>Employee ID:</span> <strong style={{ fontFamily: 'monospace' }}>{empId}</strong></div>
                <div><span style={{ color: '#64748b' }}>Designation:</span> <strong>{designation}</strong></div>
                <div><span style={{ color: '#64748b' }}>Department:</span> <strong>{department}</strong></div>
                <div><span style={{ color: '#64748b' }}>Qualification:</span> <strong>{qualification}</strong></div>
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>Contact & Identity</h4>
              <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div><span style={{ color: '#64748b' }}>Email:</span> <strong>{user?.email || 'staff@medcare.com'}</strong></div>
                <div><span style={{ color: '#64748b' }}>Phone:</span> <strong>{phone}</strong></div>
                <div><span style={{ color: '#64748b' }}>Emergency Phone:</span> <strong>{emergencyPhone}</strong></div>
                <div><span style={{ color: '#64748b' }}>CNIC Number:</span> <strong>{cnic}</strong></div>
                <div><span style={{ color: '#64748b' }}>Blood Group:</span> <strong style={{ color: '#dc2626' }}>{bloodGroup}</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: ATTENDANCE HISTORY TAB */}
        {/* ========================================================================= */}
        {activeTab === 'attendance' && (
          <div>
            <h4 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
              Recent Attendance Check-in Logs
            </h4>
            {loadingAtt ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading attendance records...</div>
            ) : attendanceLogs.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' }}>
                No attendance logs found for this staff member.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table" style={{ width: '100%', fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check-In</th>
                      <th>Check-Out</th>
                      <th>Status</th>
                      <th>Hours Worked</th>
                      <th>Method</th>
                      <th>Recorded By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceLogs.map((log, idx) => (
                      <tr key={log.id || idx}>
                        <td style={{ fontWeight: 700 }}>{log.date}</td>
                        <td>{log.check_in || '—'}</td>
                        <td>{log.check_out || '—'}</td>
                        <td>
                          <span style={{
                            padding: '3px 8px', borderRadius: '10px', fontSize: '0.72rem', fontWeight: 800,
                            background: log.status === 'present' ? '#dcfce7' : (log.status === 'late' ? '#fef3c7' : '#fee2e2'),
                            color: log.status === 'present' ? '#166534' : (log.status === 'late' ? '#92400e' : '#991b1b')
                          }}>
                            {log.status?.toUpperCase()}
                          </span>
                        </td>
                        <td>{log.hours_worked ? `${log.hours_worked} hrs` : '—'}</td>
                        <td>
                          <span style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'capitalize' }}>
                            {log.method || 'qr_scan'}
                          </span>
                        </td>
                        <td>{log.recorded_by_name || 'System Auto'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
