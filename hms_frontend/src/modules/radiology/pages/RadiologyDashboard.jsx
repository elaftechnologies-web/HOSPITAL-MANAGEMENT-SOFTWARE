import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { Scan, FileText, Upload, CheckCircle2, Clock, Search, Eye, Filter, Printer } from 'lucide-react'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'

import SearchBar from '../../../shared/components/common/SearchBar'

export default function RadiologyDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [modalityFilter, setModalityFilter] = useState('ALL')

  const [scans, setScans] = useState([
    { id: 'rad-1', patient_name: 'Usman Ali', modality: 'X-RAY', scan_type: 'Chest PA View', referring_doctor: 'Dr. Tariq Doctor', status: 'COMPLETED', report_status: 'VERIFIED', time: '1 hour ago' },
    { id: 'rad-2', patient_name: 'Sadia Bibi', modality: 'CT_SCAN', scan_type: 'CT Brain Non-Contrast', referring_doctor: 'Dr. Sarah Ahmed', status: 'IN_PROGRESS', report_status: 'PENDING', time: '30 mins ago' },
    { id: 'rad-3', patient_name: 'Rashid Mahmood', modality: 'MRI', scan_type: 'MRI Lumbar Spine', referring_doctor: 'Dr. Kamran Ortho', status: 'PENDING', report_status: 'PENDING', time: '15 mins ago' },
    { id: 'rad-4', patient_name: 'Mariam Fatima', modality: 'ULTRASOUND', scan_type: 'USG Abdomen & Pelvis', referring_doctor: 'Dr. Rabia Obstetrician', status: 'COMPLETED', report_status: 'VERIFIED', time: '2 hours ago' },
  ])

  const handlePrintRadiologyReport = async (s) => {
    try {
      toast.loading('Generating Radiology PDF Report...', { id: 'rad_print' })
      const res = await authFetch('/api/v1/reports/generate-pdf/', {
        method: 'POST',
        body: JSON.stringify({
          report_type: 'RADIOLOGY_REPORT',
          report_data: {
            report_id: s.id.toUpperCase(),
            patient_name: s.patient_name,
            patient_id: 'MRN-994021',
            study_name: `${s.modality}: ${s.scan_type}`,
            study_date: new Date().toLocaleDateString(),
            radiologist: 'Dr. Farhan Consultant Radiologist, FCPS',
            clinical_history: 'Patient presenting with chronic symptoms for evaluation.',
            technique: 'Multi-slice digital high-resolution acquisition.',
            findings: 'No significant focal abnormality seen. Clear organ margins and normal density.',
            impression: 'NORMAL RADIOLOGY FINDINGS. No evidence of acute lesion.',
            document_title: 'RADIOLOGY DIAGNOSTIC REPORT'
          }
        })
      })
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('Radiology PDF Report opened!', { id: 'rad_print' })
      } else {
        toast.error('Could not generate Radiology PDF', { id: 'rad_print' })
      }
    } catch {
      toast.error('Network error generating Radiology PDF', { id: 'rad_print' })
    }
  }

  const filteredScans = scans.filter(s => {
    const matchesSearch = s.patient_name.toLowerCase().includes(searchQuery.toLowerCase()) || s.scan_type.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesModality = modalityFilter === 'ALL' || s.modality === modalityFilter
    return matchesSearch && matchesModality
  })

  return (
    <DashboardLayout title="Radiology & Diagnostic Imaging">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(30, 41, 59, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            📡 Diagnostic Imaging • PACS & DICOM Integration
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Radiology Imaging Worklist (X-Ray / CT / MRI / USG)
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Manage diagnostic scan requests, upload DICOM images, and verify radiologist reports.
          </p>
        </div>
      </div>

      {/* Filter Pills & Search */}
      <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 240 }}>
          <SearchBar
            placeholder="Search radiology scans by patient name, scan type..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {['ALL', 'X-RAY', 'CT_SCAN', 'MRI', 'ULTRASOUND'].map(m => (
            <button
              key={m}
              onClick={() => setModalityFilter(m)}
              style={{
                padding: '6px 14px', borderRadius: '8px', border: '1px solid #cbd5e1',
                background: modalityFilter === m ? '#0f172a' : '#f8fafc',
                color: modalityFilter === m ? '#ffffff' : '#475569',
                fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer'
              }}
            >
              {m.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Scans Table */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        {filteredScans.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            <Scan size={48} style={{ marginBottom: '12px', color: '#cbd5e1' }} />
            <h4>No radiology scan requests matching filter</h4>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '12px 16px' }}>Modality</th>
                <th style={{ padding: '12px 16px' }}>Patient Name</th>
                <th style={{ padding: '12px 16px' }}>Scan Investigation</th>
                <th style={{ padding: '12px 16px' }}>Referring Doctor</th>
                <th style={{ padding: '12px 16px' }}>Scan Status</th>
                <th style={{ padding: '12px 16px' }}>Report Status</th>
                <th style={{ padding: '12px 16px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredScans.map(s => (
                <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ background: '#8b5cf615', color: '#7c3aed', padding: '3px 10px', borderRadius: '8px', fontWeight: 800, fontSize: '0.78rem', border: '1px solid #8b5cf630' }}>
                      {s.modality}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{s.patient_name}</td>
                  <td style={{ padding: '12px 16px', color: '#334155' }}>{s.scan_type}</td>
                  <td style={{ padding: '12px 16px', color: '#64748b' }}>{s.referring_doctor}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: '12px', background: s.status === 'COMPLETED' ? '#d1fae5' : '#fef3c7', color: s.status === 'COMPLETED' ? '#065f46' : '#92400e' }}>
                      {s.status}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: '12px', background: s.report_status === 'VERIFIED' ? '#e0f2fe' : '#f1f5f9', color: s.report_status === 'VERIFIED' ? '#0369a1' : '#475569' }}>
                      {s.report_status}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        onClick={() => toast.success(`Viewing Radiology Film & DICOM scan for ${s.patient_name}`)}
                        style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Eye size={14} /> View Film
                      </button>
                      <button
                        onClick={() => handlePrintRadiologyReport(s)}
                        style={{ padding: '4px 10px', borderRadius: '6px', border: 'none', background: '#0284c7', color: '#ffffff', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}
                        title="Print Formatted Radiology Report PDF"
                      >
                        <Printer size={13} /> Print PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  )
}
