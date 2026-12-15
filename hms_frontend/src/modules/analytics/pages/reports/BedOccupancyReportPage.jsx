import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetBedOccupancyReportQuery } from '../../services/analyticsApi'

export default function BedOccupancyReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetBedOccupancyReportQuery({ preset })

  const handleExportCSV = () => {
    if (!reportData?.ward_records) return
    exportToCSV('Bed_Occupancy_Report', reportData.ward_records, {
      ward_name: 'Ward Name',
      ward_type: 'Type',
      total_beds: 'Total Beds',
      occupied_beds: 'Occupied Beds',
      available_beds: 'Available Beds',
      occupancy_rate: 'Occupancy Rate (%)'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Inpatient Bed Occupancy & Capacity Report', {
      total_beds: reportData.summary?.total_beds,
      occupied_beds: reportData.summary?.occupied_beds,
      available_beds: reportData.summary?.available_beds,
      occupancy_rate: `${reportData.summary?.occupancy_rate}%`
    }, {
      ward_name: 'Ward Name',
      ward_type: 'Type',
      total_beds: 'Total Beds',
      occupied_beds: 'Occupied',
      available_beds: 'Available',
      occupancy_rate: 'Rate (%)'
    }, reportData.ward_records)
  }

  return (
    <DashboardLayout title="Inpatient Bed Occupancy Report">
      <ReportHeader
        title="Ward & Bed Occupancy Analytics Report"
        subtitle="Live ward capacity monitoring, occupied vs available bed statistics"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading bed occupancy metrics...</div>
      ) : reportData && (
        <div>
          {/* Summary Metric Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>TOTAL HOSPITAL BEDS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{reportData.summary?.total_beds}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #fee2e2' }}>
              <div style={{ fontSize: '0.78rem', color: '#991b1b', fontWeight: 700 }}>OCCUPIED BEDS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#dc2626', marginTop: '4px' }}>{reportData.summary?.occupied_beds}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #d1fae5' }}>
              <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>AVAILABLE BEDS</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{reportData.summary?.available_beds}</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e0f2fe' }}>
              <div style={{ fontSize: '0.78rem', color: '#0369a1', fontWeight: 700 }}>OCCUPANCY RATE</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0284c7', marginTop: '4px' }}>{reportData.summary?.occupancy_rate}%</div>
            </div>
          </div>

          {/* Chart */}
          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>
              Ward-wise Bed Capacity Breakdown
            </h3>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={reportData.ward_records || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="ward_name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="occupied_beds" fill="#dc2626" name="Occupied Beds" />
                  <Bar dataKey="available_beds" fill="#059669" name="Available Beds" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table */}
          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Ward Occupancy Detail Table
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Ward Name</th>
                  <th style={{ padding: '12px 16px' }}>Ward Type</th>
                  <th style={{ padding: '12px 16px' }}>Total Beds</th>
                  <th style={{ padding: '12px 16px' }}>Occupied</th>
                  <th style={{ padding: '12px 16px' }}>Available</th>
                  <th style={{ padding: '12px 16px' }}>Occupancy Rate</th>
                </tr>
              </thead>
              <tbody>
                {reportData.ward_records?.map((w, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{w.ward_name}</td>
                    <td style={{ padding: '12px 16px', color: '#64748b' }}>{w.ward_type}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>{w.total_beds}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: '#dc2626' }}>{w.occupied_beds}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: '#059669' }}>{w.available_beds}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ padding: '2px 8px', background: w.occupancy_rate > 80 ? '#fee2e2' : '#d1fae5', color: w.occupancy_rate > 80 ? '#991b1b' : '#065f46', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                        {w.occupancy_rate}%
                      </span>
                    </td>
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
