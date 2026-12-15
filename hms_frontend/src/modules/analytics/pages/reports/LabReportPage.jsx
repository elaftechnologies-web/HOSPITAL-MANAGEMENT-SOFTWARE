import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import toast from 'react-hot-toast'
import authFetch from '../../../../services/authFetch'
import { Printer } from 'lucide-react'
import { useGetLabReportQuery } from '../../services/analyticsApi'

export default function LabReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetLabReportQuery({ preset })

  const handlePrintDynamicPDF = async () => {
    try {
      toast.loading('Rendering active Lab Report PDF format...', { id: 'lab_print' })
      const res = await authFetch('/api/v1/reports/lab/demo/pdf/')
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('Lab PDF report rendered and opened!', { id: 'lab_print' })
      } else {
        toast.error('Failed to render Lab PDF', { id: 'lab_print' })
      }
    } catch {
      toast.error('Network error rendering PDF', { id: 'lab_print' })
    }
  }

  const handleExportCSV = () => {
    if (!reportData?.table_records) return
    exportToCSV('Laboratory_Test_Report', reportData.table_records, {
      test_name: 'Test Name',
      patient_name: 'Patient Name',
      price: 'Price (PKR)',
      status: 'Status',
      date: 'Requested Date'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Laboratory Test Statistics Report', {
      total_tests: reportData.summary?.total_tests,
      completed_tests: reportData.summary?.completed,
      pending_tests: reportData.summary?.pending
    }, {
      test_name: 'Test Name',
      patient_name: 'Patient',
      price: 'Price',
      status: 'Status',
      date: 'Date'
    }, reportData.table_records)
  }

  return (
    <DashboardLayout title="Laboratory Analytics Report">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
        <button
          className="btn btn-primary"
          onClick={handlePrintDynamicPDF}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#0284c7', borderColor: '#0284c7' }}
        >
          <Printer size={16} /> Print Active Formatted Lab PDF
        </button>
      </div>

      <ReportHeader
        title="Laboratory Test Volume & Top Investigations"
        subtitle="Completed vs pending lab test orders and investigation breakdown"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading lab analytics...</div>
      ) : reportData && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>TOTAL LAB TESTS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{reportData.summary?.total_tests}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #d1fae5' }}>
              <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>COMPLETED TESTS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{reportData.summary?.completed}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #fef3c7' }}>
              <div style={{ fontSize: '0.78rem', color: '#92400e', fontWeight: 700 }}>PENDING / PROCESSING</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#d97706', marginTop: '4px' }}>{reportData.summary?.pending}</div>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>Top Ordered Investigations</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={reportData.top_tests || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="test__name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} name="Orders Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Raw Lab Tests Audit Table
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Test Name</th>
                  <th style={{ padding: '12px 16px' }}>Patient Name</th>
                  <th style={{ padding: '12px 16px' }}>Price</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {reportData.table_records?.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{r.test_name}</td>
                    <td style={{ padding: '12px 16px' }}>{r.patient_name}</td>
                    <td style={{ padding: '12px 16px' }}>PKR {r.price}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ padding: '2px 8px', background: r.status === 'completed' ? '#d1fae5' : '#fef3c7', color: r.status === 'completed' ? '#065f46' : '#92400e', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                        {r.status?.toUpperCase()}
                      </span>
                    </td>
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
