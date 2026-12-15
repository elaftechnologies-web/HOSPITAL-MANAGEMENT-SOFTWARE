import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetPharmacyReportQuery } from '../../services/analyticsApi'

export default function PharmacyReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetPharmacyReportQuery({ preset })

  const handleExportCSV = () => {
    if (!reportData?.table_records) return
    exportToCSV('Pharmacy_Sales_Report', reportData.table_records, {
      invoice_number: 'Receipt Number',
      customer_name: 'Customer Name',
      grand_total: 'Grand Total (PKR)',
      payment_method: 'Payment Method',
      date: 'Date & Time'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Pharmacy Sales & Medicine Volume Report', {
      total_sales: `PKR ${reportData.summary?.total_sales?.toLocaleString()}`,
      total_orders: reportData.summary?.total_orders
    }, {
      invoice_number: 'Receipt No',
      customer_name: 'Customer',
      grand_total: 'Total (PKR)',
      payment_method: 'Method',
      date: 'Date'
    }, reportData.table_records)
  }

  return (
    <DashboardLayout title="Pharmacy Sales Analytics Report">
      <ReportHeader
        title="Pharmacy Sales & Top Dispensed Medications"
        subtitle="POS prescription sales, top selling drugs, & revenue analytics"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading pharmacy analytics...</div>
      ) : reportData && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #d1fae5' }}>
              <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>TOTAL PHARMACY SALES REVENUE</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>PKR {reportData.summary?.total_sales?.toLocaleString()}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e0f2fe' }}>
              <div style={{ fontSize: '0.78rem', color: '#0369a1', fontWeight: 700 }}>TOTAL DISPENSED ORDERS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0284c7', marginTop: '4px' }}>{reportData.summary?.total_orders} Orders</div>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>Top Selling Medications</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={reportData.best_sellers || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="drug__name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="total_qty" fill="#059669" radius={[6, 6, 0, 0]} name="Units Sold" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Pharmacy POS Sales Receipts Ledger
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Receipt No.</th>
                  <th style={{ padding: '12px 16px' }}>Customer / Patient</th>
                  <th style={{ padding: '12px 16px' }}>Grand Total</th>
                  <th style={{ padding: '12px 16px' }}>Payment Method</th>
                  <th style={{ padding: '12px 16px' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {reportData.table_records?.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontWeight: 700, color: '#2563eb' }}>{r.invoice_number}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>{r.customer_name}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: '#059669' }}>PKR {r.grand_total?.toLocaleString()}</td>
                    <td style={{ padding: '12px 16px', color: '#475569' }}>{r.payment_method}</td>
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
