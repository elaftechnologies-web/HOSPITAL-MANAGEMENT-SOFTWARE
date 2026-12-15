import React, { useState, useEffect, useRef } from 'react'
import { Html5QrcodeScanner } from 'html5-qrcode'
import {
  Camera, CheckCircle2, XCircle, Clock, UserCheck, ShieldCheck,
  Zap, LogIn, LogOut, RefreshCw, AlertCircle
} from 'lucide-react'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'

export default function QRTerminalScanner({ onAttendanceRecorded, staffList = [] }) {
  const [scanResult, setScanResult] = useState(null) // { success: bool, action: string, message: string, staff: obj, check_in_time: str, check_out_time: str, hours_worked: num }
  const [verifying, setVerifying] = useState(false)
  const [manualTokenInput, setManualTokenInput] = useState('')
  const [cameraActive, setCameraActive] = useState(false)
  const scannerRef = useRef(null)

  // Real-Time Server-Side Verification API Call
  const processQRToken = async (qrToken) => {
    if (!qrToken || verifying) return

    setVerifying(true)
    try {
      const res = await authFetch('/api/v1/staff/attendance/verify-qr/', {
        method: 'POST',
        body: JSON.stringify({ qr_token: qrToken })
      })

      const data = await res.json()
      if (res.ok) {
        setScanResult({
          success: true,
          action: data.action,
          message: data.message,
          staff: data.staff,
          check_in_time: data.check_in_time,
          check_out_time: data.check_out_time,
          hours_worked: data.hours_worked,
          status: data.status
        })

        toast.success(`✅ ${data.message}`)
        if (onAttendanceRecorded) onAttendanceRecorded()
      } else {
        setScanResult({
          success: false,
          message: data.error || 'Invalid or Unrecognized Staff QR Token'
        })
        toast.error(data.error || 'Invalid QR Card')
      }
    } catch {
      setScanResult({
        success: false,
        message: 'Server verification network error'
      })
      toast.error('Network error during QR verification')
    } finally {
      setVerifying(false)

      // Auto clear banner after 4 seconds for next staff scan
      setTimeout(() => {
        setScanResult(null)
      }, 4500)
    }
  }

  // Camera scanner setup
  useEffect(() => {
    let scanner = null
    if (cameraActive) {
      scanner = new Html5QrcodeScanner(
        'qr-reader-viewport',
        { fps: 10, qrbox: { width: 250, height: 250 } },
        /* verbose= */ false
      )

      scanner.render(
        (decodedText) => {
          processQRToken(decodedText)
        },
        (error) => {
          // ignore frame decode errors
        }
      )
      scannerRef.current = scanner
    }

    return () => {
      if (scannerRef.current) {
        try {
          scannerRef.current.clear()
        } catch {
          // silent cleanup
        }
      }
    }
  }, [cameraActive])

  // Handle manual submit / simulator
  const handleManualSubmit = (e) => {
    e.preventDefault()
    if (manualTokenInput.trim()) {
      processQRToken(manualTokenInput.trim())
      setManualTokenInput('')
    }
  }

  return (
    <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
        <div>
          <h3 style={{ margin: 0, fontWeight: 800, color: '#0f172a', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Zap size={20} color="#2563eb" /> Hospital Entrance Attendance Kiosk / Terminal
          </h3>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 2 }}>
            Real-time server-verified QR Check-in & Check-out terminal
          </div>
        </div>

        <button
          onClick={() => setCameraActive(!cameraActive)}
          style={{
            background: cameraActive ? '#fef2f2' : '#eff6ff',
            color: cameraActive ? '#dc2626' : '#2563eb',
            border: `1px solid ${cameraActive ? '#fecaca' : '#bfdbfe'}`,
            borderRadius: '10px', padding: '8px 14px', fontWeight: 800,
            fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
          }}
        >
          <Camera size={16} /> {cameraActive ? 'Stop Camera Scan' : 'Start Camera Scan'}
        </button>
      </div>

      {/* Main Scanner Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', alignItems: 'start' }}>
        
        {/* Left Column: Camera Viewport / Quick Terminal Input */}
        <div>
          {cameraActive ? (
            <div style={{ background: '#0f172a', borderRadius: '12px', overflow: 'hidden', padding: '0.5rem', border: '2px solid #2563eb' }}>
              <div id="qr-reader-viewport" style={{ width: '100%' }} />
            </div>
          ) : (
            <div style={{ background: '#f8fafc', borderRadius: '12px', border: '2px dashed #cbd5e1', padding: '1.5rem', textAlign: 'center' }}>
              <Camera size={36} color="#94a3b8" style={{ marginBottom: '0.5rem' }} />
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#334155' }}>Camera Scanner Offline</div>
              <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '4px 0 1rem' }}>
                Click "Start Camera Scan" to use browser camera or select a staff member below to simulate scanner input.
              </p>
            </div>
          )}

          {/* Quick Staff QR Token Simulator Dropdown */}
          <div style={{ marginTop: '1rem', background: '#f1f5f9', padding: '0.85rem', borderRadius: '10px' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#475569', marginBottom: 4 }}>
              ⚡ TEST SIMULATOR: Select Staff Member to Scan
            </label>
            <select
              className="form-control"
              style={{ fontSize: '0.82rem' }}
              onChange={(e) => {
                if (e.target.value) processQRToken(e.target.value)
              }}
              defaultValue=""
            >
              <option value="" disabled>-- Select Staff Member --</option>
              {staffList.map(s => (
                <option key={s.id} value={s.qr_token || s.id}>
                  {s.user?.full_name || s.name} ({s.employee_id} • {s.designation})
                </option>
              ))}
            </select>
          </div>

          {/* Manual Token Code Form */}
          <form onSubmit={handleManualSubmit} style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Paste or type Staff QR Token..."
              value={manualTokenInput}
              onChange={(e) => setManualTokenInput(e.target.value)}
              style={{ fontSize: '0.82rem' }}
            />
            <button type="submit" disabled={verifying} className="btn btn-primary" style={{ flexShrink: 0, padding: '0 1rem' }}>
              {verifying ? 'Verifying...' : 'Scan Token'}
            </button>
          </form>
        </div>

        {/* Right Column: Live Animated Result Banner */}
        <div>
          {verifying && (
            <div style={{ background: '#eff6ff', borderRadius: '12px', border: '1px solid #bfdbfe', padding: '2rem', textAlign: 'center', color: '#1d4ed8' }}>
              <RefreshCw size={32} className="spin" style={{ margin: '0 auto 0.5rem' }} />
              <div style={{ fontWeight: 800, fontSize: '1rem' }}>Verifying QR Token Server-Side...</div>
              <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>Checking staff database and attendance record</div>
            </div>
          )}

          {!verifying && scanResult && (
            <div
              style={{
                background: scanResult.success ? '#f0fdf4' : '#fef2f2',
                border: `2px solid ${scanResult.success ? '#22c55e' : '#ef4444'}`,
                borderRadius: '16px', padding: '1.25rem',
                boxShadow: '0 10px 25px rgba(0,0,0,0.06)', animation: 'fadeIn 0.3s ease-in-out'
              }}
            >
              {scanResult.success ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#15803d', marginBottom: '0.75rem' }}>
                    <CheckCircle2 size={28} />
                    <div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 900 }}>ATTENDANCE VERIFIED</div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{scanResult.message}</div>
                    </div>
                  </div>

                  {scanResult.staff && (
                    <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #dcfce7', display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <div style={{ width: 50, height: 50, borderRadius: '10px', background: '#dcfce7', color: '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.2rem', flexShrink: 0 }}>
                        {scanResult.staff.name.charAt(0)}
                      </div>

                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>{scanResult.staff.name}</div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          ID: <strong>{scanResult.staff.employee_id}</strong> • {scanResult.staff.designation} ({scanResult.staff.department})
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', marginTop: '6px', fontSize: '0.78rem', color: '#16a34a', fontWeight: 800 }}>
                          {scanResult.check_in_time && <div>📥 Check-In: {scanResult.check_in_time}</div>}
                          {scanResult.check_out_time && <div>📤 Check-Out: {scanResult.check_out_time}</div>}
                          {scanResult.hours_worked !== undefined && <div>⏱️ Hours: {scanResult.hours_worked} hrs</div>}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ color: '#b91c1c' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.5rem' }}>
                    <XCircle size={28} />
                    <div style={{ fontSize: '1.1rem', fontWeight: 900 }}>VERIFICATION REJECTED</div>
                  </div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>{scanResult.message}</div>
                </div>
              )}
            </div>
          )}

          {!verifying && !scanResult && (
            <div style={{ background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
              <ShieldCheck size={48} style={{ opacity: 0.3, marginBottom: '0.5rem' }} />
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#475569' }}>Scanner Ready for Next Staff Member</div>
              <p style={{ fontSize: '0.78rem', margin: '4px 0 0' }}>Hold staff ID card QR code in front of camera or select staff above.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
