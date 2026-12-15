import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetRevenueReportQuery } from '../../services/analyticsApi'

export default function RevenueReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetRevenueReportQuery({ preset })

  const handleExportCSV = () => {
    if (!reportData?.table_records) return
    exportToCSV('Revenue_Report', reportData.table_records, {
      invoice_number: 'Invoice Number',
      patient_name: 'Patient Name',
      total_amount: 'Total Billed (PKR)',
      paid_amount: 'Paid Amount (PKR)',
      status: 'Status',
      date: 'Invoice Date'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Hospital Financial & Revenue Report', {
      total_billed: `PKR ${reportData.summary?.total_billed?.toLocaleString()}`,
      total_paid: `PKR ${reportData.summary?.total_paid?.toLocaleString()}`,
      pending_balance: `PKR ${reportData.summary?.pending_balance?.toLocaleString()}`
    }, {
      invoice_number: 'Invoice No',
      patient_name: 'Patient',
      total_amount: 'Billed',
      paid_amount: 'Paid',
      status: 'Status'
    }, reportData.table_records)
  }

  return (
    <DashboardLayout title="Financial & Revenue Analytics Report">
      <ReportHeader
        title="Hospital Revenue Summary & Department Breakdown"
        subtitle="Live income analytics by Consultation, Pharmacy, Laboratory, & Ward Rooms"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading live revenue metrics...</div>
      ) : reportData && (
        <div>
          {/* Summary Metric Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #d1fae5' }}>
              <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>TOTAL REVENUE COLLECTED</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>
                PKR {reportData.summary?.total_paid?.toLocaleString()}
              </div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e0f2fe' }}>
              <div style={{ fontSize: '0.78rem', color: '#0369a1', fontWeight: 700 }}>TOTAL BILLED AMOUNT</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0284c7', marginTop: '4px' }}>
                PKR {reportData.summary?.total_billed?.toLocaleString()}
              </div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #fef3c7' }}>
              <div style={{ fontSize: '0.78rem', color: '#92400e', fontWeight: 700 }}>PENDING BALANCE</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#d97706', marginTop: '4px' }}>
                PKR {reportData.summary?.pending_balance?.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Department Breakdown Bar Chart */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>
                Revenue by Department Breakdown
              </h3>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={reportData.dept_breakdown || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="department" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="amount" fill="#059669" radius={[6, 6, 0, 0]} name="Revenue (PKR)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>
                Daily Revenue Collection Trend
              </h3>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <LineChart data={reportData.daily_trends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip />
                    <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} name="Income (PKR)" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Raw Invoices Table */}
          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Financial Invoices & Payment Ledger
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Invoice No.</th>
                  <th style={{ padding: '12px 16px' }}>Patient Name</th>
                  <th style={{ padding: '12px 16px' }}>Total Billed</th>
                  <th style={{ padding: '12px 16px' }}>Paid Amount</th>
                  <th style={{ padding: '12px 16px' }}>Status</th>
                  <th style={{ padding: '12px 16px' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {reportData.table_records?.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>{r.invoice_number}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>{r.patient_name}</td>
                    <td style={{ padding: '12px 16px' }}>PKR {r.total_amount?.toLocaleString()}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: '#059669' }}>PKR {r.paid_amount?.toLocaleString()}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ padding: '2px 8px', background: r.status === 'paid' ? '#d1fae5' : '#fef3c7', color: r.status === 'paid' ? '#065f46' : '#92400e', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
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
