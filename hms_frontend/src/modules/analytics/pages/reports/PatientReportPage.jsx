import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetPatientReportQuery } from '../../services/analyticsApi'

export default function PatientReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetPatientReportQuery({ preset })

  const handleExportCSV = () => {
    if (!reportData?.table_records) return
    exportToCSV('Patient_Statistics_Report', reportData.table_records, {
      visit_number: 'Visit Number',
      patient_name: 'Patient Name',
      gender: 'Gender',
      visit_type: 'Visit Type',
      doctor_name: 'Attending Doctor',
      status: 'Status',
      created_at: 'Date & Time'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Patient Statistics & Volume Report', {
      total_visits: reportData.summary?.total_visits,
      opd_visits: reportData.summary?.opd,
      ipd_visits: reportData.summary?.ipd,
      emergency_visits: reportData.summary?.emergency
    }, {
      visit_number: 'Visit Number',
      patient_name: 'Patient Name',
      visit_type: 'Type',
      doctor_name: 'Doctor',
      status: 'Status'
    }, reportData.table_records)
  }

  return (
    <DashboardLayout title="Patient Statistics & Demographic Report">
      <ReportHeader
        title="Total Patients & Clinical Volume Statistics"
        subtitle="OPD walk-ins, IPD admissions, & ER emergency volume breakdown"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading live patient analytics...</div>
      ) : reportData && (
        <div>
          {/* Summary Metric Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>TOTAL PATIENT VISITS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>{reportData.summary?.total_visits}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>OPD WALK-INS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{reportData.summary?.opd}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>IPD ADMISSIONS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#7c3aed', marginTop: '4px' }}>{reportData.summary?.ipd}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>EMERGENCY (ER)</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#dc2626', marginTop: '4px' }}>{reportData.summary?.emergency}</div>
            </div>
          </div>

          {/* Recharts Area Chart */}
          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>
              Daily Patient Volume Trend (OPD vs IPD vs ER)
            </h3>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <AreaChart data={reportData.daily_trends || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <Area type="monotone" dataKey="opd" stackId="1" stroke="#059669" fill="#d1fae5" name="OPD" />
                  <Area type="monotone" dataKey="ipd" stackId="1" stroke="#7c3aed" fill="#ede9fe" name="IPD" />
                  <Area type="monotone" dataKey="emergency" stackId="1" stroke="#dc2626" fill="#fee2e2" name="ER" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table Data */}
          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Detailed Patient Visits Audit Table
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Visit No.</th>
                  <th style={{ padding: '12px 16px' }}>Patient Name</th>
                  <th style={{ padding: '12px 16px' }}>Gender</th>
                  <th style={{ padding: '12px 16px' }}>Type</th>
                  <th style={{ padding: '12px 16px' }}>Attending Doctor</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {reportData.table_records?.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>{r.visit_number}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>{r.patient_name}</td>
                    <td style={{ padding: '12px 16px', color: '#64748b' }}>{r.gender}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{r.visit_type}</td>
                    <td style={{ padding: '12px 16px' }}>{r.doctor_name}</td>
                    <td style={{ padding: '12px 16px' }}><span style={{ padding: '2px 8px', background: '#f1f5f9', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>{r.status}</span></td>
                    <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8rem' }}>{r.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
