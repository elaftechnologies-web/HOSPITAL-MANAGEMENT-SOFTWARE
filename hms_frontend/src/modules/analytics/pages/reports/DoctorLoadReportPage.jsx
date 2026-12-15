import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetDoctorLoadReportQuery } from '../../services/analyticsApi'

export default function DoctorLoadReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetDoctorLoadReportQuery({ preset })

  const handleExportCSV = () => {
    if (!reportData?.doctor_records) return
    exportToCSV('Doctor_Patient_Load_Report', reportData.doctor_records, {
      doctor_name: 'Doctor Name',
      department: 'Department',
      designation: 'Designation',
      patient_count: 'Patients Attended'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Doctor Clinical Workload & Patient Load Report', {
      total_doctors: reportData.summary?.total_doctors,
      total_consultations: reportData.summary?.total_consultations
    }, {
      doctor_name: 'Doctor',
      department: 'Department',
      designation: 'Role',
      patient_count: 'Visits'
    }, reportData.doctor_records)
  }

  return (
    <DashboardLayout title="Doctor Load Analytics Report">
      <ReportHeader
        title="Doctor-wise Patient Load & Consultations Volume"
        subtitle="Individual physician patient workload and OPD/IPD consultation distribution"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading doctor workload analytics...</div>
      ) : reportData && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e0f2fe' }}>
              <div style={{ fontSize: '0.78rem', color: '#0369a1', fontWeight: 700 }}>ACTIVE MEDICAL STAFF</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0284c7', marginTop: '4px' }}>{reportData.summary?.total_doctors} Doctors</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #d1fae5' }}>
              <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>TOTAL CONSULTATIONS COMPLETED</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{reportData.summary?.total_consultations} Visits</div>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>Patient Volume per Doctor</h3>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={reportData.doctor_records || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="doctor_name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="patient_count" fill="#2563eb" radius={[6, 6, 0, 0]} name="Patient Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Doctor Workload Detail Table
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Doctor Name</th>
                  <th style={{ padding: '12px 16px' }}>Department</th>
                  <th style={{ padding: '12px 16px' }}>Designation</th>
                  <th style={{ padding: '12px 16px' }}>Patients Attended</th>
                </tr>
              </thead>
              <tbody>
                {reportData.doctor_records?.map((d, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{d.doctor_name}</td>
                    <td style={{ padding: '12px 16px', color: '#64748b' }}>{d.department}</td>
                    <td style={{ padding: '12px 16px', color: '#475569' }}>{d.designation}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: '#2563eb' }}>{d.patient_count} Patients</td>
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
