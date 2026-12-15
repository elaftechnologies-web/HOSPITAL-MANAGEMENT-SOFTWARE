import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetOTReportQuery } from '../../services/analyticsApi'

export default function OTSurgReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetOTReportQuery({ preset })

  const handleExportCSV = () => {
    if (!reportData?.table_records) return
    exportToCSV('OT_Surgeries_Report', reportData.table_records, {
      procedure: 'Surgical Procedure',
      patient_name: 'Patient Name',
      ot_room: 'OT Room',
      surgeon: 'Surgeon Doctor',
      status: 'Status'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Operation Theatre Surgeries Report', {
      total_surgeries: reportData.summary?.total_surgeries,
      completed: reportData.summary?.completed,
      scheduled: reportData.summary?.scheduled
    }, {
      procedure: 'Procedure',
      patient_name: 'Patient',
      ot_room: 'OT Room',
      surgeon: 'Surgeon',
      status: 'Status'
    }, reportData.table_records)
  }

  return (
    <DashboardLayout title="Operation Theatre Analytics Report">
      <ReportHeader
        title="Operation Theatre (OT) Surgeries Summary"
        subtitle="Surgical procedures volume, OT room utilization, & surgeon statistics"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading OT analytics...</div>
      ) : reportData && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>TOTAL OT PROCEDURES</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{reportData.summary?.total_surgeries}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #d1fae5' }}>
              <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>COMPLETED SURGERIES</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{reportData.summary?.completed}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e0f2fe' }}>
              <div style={{ fontSize: '0.78rem', color: '#0369a1', fontWeight: 700 }}>UPCOMING SCHEDULED</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0284c7', marginTop: '4px' }}>{reportData.summary?.scheduled}</div>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>Surgical Procedure Volume</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={reportData.procedures || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="procedure" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0284c7" radius={[6, 6, 0, 0]} name="Surgeries Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Operation Theatre Schedule Table
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Procedure Name</th>
                  <th style={{ padding: '12px 16px' }}>Patient Name</th>
                  <th style={{ padding: '12px 16px' }}>OT Room</th>
                  <th style={{ padding: '12px 16px' }}>Surgeon</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {reportData.table_records?.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{r.procedure}</td>
                    <td style={{ padding: '12px 16px' }}>{r.patient_name}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 600, color: '#2563eb' }}>{r.ot_room}</td>
                    <td style={{ padding: '12px 16px' }}>{r.surgeon}</td>
                    <td style={{ padding: '12px 16px' }}><span style={{ padding: '2px 8px', background: r.status === 'Completed' ? '#d1fae5' : '#e0f2fe', color: r.status === 'Completed' ? '#065f46' : '#0369a1', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>{r.status}</span></td>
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
