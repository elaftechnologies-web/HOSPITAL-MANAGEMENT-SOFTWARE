import React, { useState } from 'react'
import DashboardLayout from '../../../../shared/components/layout/DashboardLayout'
import ReportHeader from '../../components/ReportHeader'
import { exportToCSV, exportToPDF } from '../../utils/exportUtils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useGetStaffAttendanceReportQuery } from '../../services/analyticsApi'

export default function StaffAttendanceReportPage() {
  const [preset, setPreset] = useState('month')
  const { data: reportData, isLoading: loading } = useGetStaffAttendanceReportQuery({ preset })

  const handleExportCSV = () => {
    if (!reportData?.table_records) return
    exportToCSV('Staff_Attendance_Report', reportData.table_records, {
      employee_id: 'Employee ID',
      staff_name: 'Staff Name',
      department: 'Department',
      designation: 'Designation',
      shift: 'Shift'
    })
  }

  const handleExportPDF = () => {
    if (!reportData) return
    exportToPDF('Staff Attendance & Roster Summary', {
      total_staff: reportData.summary?.total_staff,
      on_duty_today: reportData.summary?.on_duty_today
    }, {
      employee_id: 'Emp ID',
      staff_name: 'Name',
      department: 'Department',
      designation: 'Role',
      shift: 'Shift'
    }, reportData.table_records)
  }

  return (
    <DashboardLayout title="Staff Attendance Report">
      <ReportHeader
        title="Staff Attendance & Department Roster Report"
        subtitle="Department-wise staffing levels, shift distribution, & employee attendance"
        preset={preset}
        onPresetChange={setPreset}
        onExportCSV={handleExportCSV}
        onExportPDF={handleExportPDF}
      />

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading staff attendance metrics...</div>
      ) : reportData && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>TOTAL REGISTERED STAFF</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{reportData.summary?.total_staff} Staff</div>
            </div>
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #d1fae5' }}>
              <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 700 }}>ON DUTY TODAY</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{reportData.summary?.on_duty_today} Staff</div>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>Staff Distribution by Department</h3>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={reportData.dept_summary || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="department__name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} name="Employees Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e2e8f0', fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>
              Staff Roster Table
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '12px 16px' }}>Emp ID</th>
                  <th style={{ padding: '12px 16px' }}>Staff Name</th>
                  <th style={{ padding: '12px 16px' }}>Department</th>
                  <th style={{ padding: '12px 16px' }}>Designation</th>
                  <th style={{ padding: '12px 16px' }}>Assigned Shift</th>
                </tr>
              </thead>
              <tbody>
                {reportData.table_records?.map((r, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontWeight: 700, color: '#4f46e5' }}>{r.employee_id}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>{r.staff_name}</td>
                    <td style={{ padding: '12px 16px', color: '#64748b' }}>{r.department}</td>
                    <td style={{ padding: '12px 16px' }}>{r.designation}</td>
                    <td style={{ padding: '12px 16px' }}><span style={{ padding: '2px 8px', background: '#e0e7ff', color: '#3730a3', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>{r.shift}</span></td>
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
