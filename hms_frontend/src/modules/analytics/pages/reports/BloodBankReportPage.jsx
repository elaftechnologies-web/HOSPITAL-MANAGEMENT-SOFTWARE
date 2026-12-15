import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetBloodBankReportQuery } from '../../services/analyticsApi'

export default function BloodBankReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetBloodBankReportQuery({ preset })

  const handleExportCSV = () => {
    if (!reportData?.stock_units) return
    exportToCSV('Blood_Bank_Inventory_Report', reportData.stock_units, {
      group: 'Blood Group',
      units: 'Units Available'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Blood Bank Stock & Donor Report', {
      total_units: reportData.summary?.total_units,
      low_stock_groups: reportData.summary?.low_stock_groups
    }, {
      group: 'Blood Group',
      units: 'Available Units'
    }, reportData.stock_units)
  }

  return (
    <DashboardLayout title="Blood Bank Inventory Report">
      <ReportHeader
        title="Blood Bank Stock Units & Donor Log Report"
        subtitle="Real-time blood group availability (A±, B±, O±, AB±) & critical stock warnings"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading blood bank metrics...</div>
      ) : reportData && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #fee2e2' }}>
              <div style={{ fontSize: '0.78rem', color: '#991b1b', fontWeight: 700 }}>TOTAL AVAILABLE BLOOD UNITS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#be123c', marginTop: '4px' }}>{reportData.summary?.total_units} Units</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #fef3c7' }}>
              <div style={{ fontSize: '0.78rem', color: '#92400e', fontWeight: 700 }}>CRITICAL LOW STOCK GROUPS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#d97706', marginTop: '4px' }}>{reportData.summary?.low_stock_groups} Groups</div>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>Blood Group Inventory Units</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={reportData.stock_units || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="group" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="units" fill="#be123c" radius={[6, 6, 0, 0]} name="Units Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Recent Donors Log Table
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Blood Group</th>
                  <th style={{ padding: '12px 16px' }}>Donor Name</th>
                  <th style={{ padding: '12px 16px' }}>Contact Phone</th>
                  <th style={{ padding: '12px 16px' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {reportData.table_records?.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px' }}><span style={{ padding: '4px 10px', background: '#ffe4e6', color: '#be123c', borderRadius: '8px', fontWeight: 900 }}>{r.group}</span></td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>{r.donor_name}</td>
                    <td style={{ padding: '12px 16px', color: '#475569' }}>{r.contact}</td>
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
