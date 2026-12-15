import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetRadiologyReportQuery } from '../../services/analyticsApi'

export default function RadiologyReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetRadiologyReportQuery({ preset })

  const handleExportCSV = () => {
    if (!reportData?.table_records) return
    exportToCSV('Radiology_Scans_Report', reportData.table_records, {
      scan_type: 'Scan Type',
      modality: 'Modality',
      patient_name: 'Patient Name',
      status: 'Status',
      date: 'Date'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Radiology & Imaging Volume Report', {
      total_scans: reportData.summary?.total_scans,
      total_revenue: `PKR ${reportData.summary?.total_revenue?.toLocaleString()}`
    }, {
      scan_type: 'Scan Type',
      modality: 'Modality',
      patient_name: 'Patient',
      status: 'Status',
      date: 'Date'
    }, reportData.table_records)
  }

  return (
    <DashboardLayout title="Radiology Imaging Report">
      <ReportHeader
        title="Radiology & Diagnostic Scans Summary"
        subtitle="X-Ray, CT Scan, MRI, and Ultrasound imaging volume & revenue analytics"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading radiology analytics...</div>
      ) : reportData && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>TOTAL SCANS PERFORMED</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#7c3aed', marginTop: '4px' }}>{reportData.summary?.total_scans}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #d1fae5' }}>
              <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>ESTIMATED IMAGING REVENUE</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>PKR {reportData.summary?.total_revenue?.toLocaleString()}</div>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>Scan Volume by Modality</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={reportData.modalities || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="modality" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#7c3aed" radius={[6, 6, 0, 0]} name="Scans Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Recent Radiology Scans Table
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Modality</th>
                  <th style={{ padding: '12px 16px' }}>Scan Investigation</th>
                  <th style={{ padding: '12px 16px' }}>Patient Name</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {reportData.table_records?.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: '#7c3aed' }}>{r.modality}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>{r.scan_type}</td>
                    <td style={{ padding: '12px 16px' }}>{r.patient_name}</td>
                    <td style={{ padding: '12px 16px' }}><span style={{ padding: '2px 8px', background: '#d1fae5', color: '#065f46', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>{r.status}</span></td>
                    <td style={{ padding: '12px 16px', color: '#64748b', fontSize: '0.8rem' }}>{r.date}</td>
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
