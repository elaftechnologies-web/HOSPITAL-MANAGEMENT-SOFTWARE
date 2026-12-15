import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { useGetReportsOverviewQuery } from '../services/analyticsApi'
import {
  Users, DollarSign, BedDouble, FlaskConical, Scan,
  Droplets, Pill, Stethoscope, Syringe, UserCheck, ChevronRight
} from 'lucide-react'

export default function ReportsOverviewPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const basePath = location.pathname.startsWith('/admin') ? '/admin/reports' : '/reports'

  const { data: overviewData, isLoading } = useGetReportsOverviewQuery(undefined, {
    pollingInterval: 30000
  })

  const reportCards = [
    {
      id: 'patients',
      title: 'Total Patients Summary',
      route: `${basePath}/patients`,
      icon: Users,
      color: '#2563eb',
      bgLight: '#eff6ff',
      stat: overviewData?.patients?.total ? `${overviewData.patients.total} Patients` : 'View Details',
      subtext: `OPD: ${overviewData?.patients?.opd || 0} • IPD: ${overviewData?.patients?.ipd || 0} • ER: ${overviewData?.patients?.emergency || 0}`
    },
    {
      id: 'revenue',
      title: 'Revenue Summary',
      route: `${basePath}/revenue`,
      icon: DollarSign,
      color: '#059669',
      bgLight: '#ecfdf5',
      stat: overviewData?.revenue?.monthly_total ? `PKR ${overviewData.revenue.monthly_total.toLocaleString()}` : 'View Details',
      subtext: 'Consultation, Pharmacy, Lab & Ward income breakdown'
    },
    {
      id: 'bed-occupancy',
      title: 'Bed Occupancy',
      route: `${basePath}/bed-occupancy`,
      icon: BedDouble,
      color: '#dc2626',
      bgLight: '#fef2f2',
      stat: overviewData?.bed_occupancy?.rate !== undefined ? `${overviewData.bed_occupancy.rate}% Occupancy` : 'View Details',
      subtext: `${overviewData?.bed_occupancy?.occupied || 0} Occupied / ${overviewData?.bed_occupancy?.total_beds || 0} Total Beds`
    },
    {
      id: 'lab',
      title: 'Lab Tests Summary',
      route: `${basePath}/lab`,
      icon: FlaskConical,
      color: '#7c3aed',
      bgLight: '#f5f3ff',
      stat: overviewData?.lab?.total ? `${overviewData.lab.total} Tests` : 'View Details',
      subtext: `Completed: ${overviewData?.lab?.completed || 0} • Top investigations`
    },
    {
      id: 'radiology',
      title: 'Radiology Summary',
      route: `${basePath}/radiology`,
      icon: Scan,
      color: '#0284c7',
      bgLight: '#f0f9ff',
      stat: overviewData?.radiology?.total_scans ? `${overviewData.radiology.total_scans} Scans` : 'View Details',
      subtext: 'X-Ray, CT Scan, MRI & Ultrasound volume'
    },
    {
      id: 'blood-bank',
      title: 'Blood Bank Stock',
      route: `${basePath}/blood-bank`,
      icon: Droplets,
      color: '#be123c',
      bgLight: '#fff1f2',
      stat: overviewData?.blood_bank?.total_units ? `${overviewData.blood_bank.total_units} Units` : 'View Details',
      subtext: 'Blood Group Units (A±, B±, O±, AB±) & Donors'
    },
    {
      id: 'pharmacy',
      title: 'Pharmacy Sales Summary',
      route: `${basePath}/pharmacy`,
      icon: Pill,
      color: '#d97706',
      bgLight: '#fffbeb',
      stat: overviewData?.pharmacy?.monthly_sales ? `PKR ${overviewData.pharmacy.monthly_sales.toLocaleString()}` : 'View Details',
      subtext: 'Prescription POS sales & top dispensed drugs'
    },
    {
      id: 'doctors',
      title: 'Doctor-wise Patient Load',
      route: `${basePath}/doctors`,
      icon: Stethoscope,
      color: '#4f46e5',
      bgLight: '#eef2ff',
      stat: overviewData?.doctors?.total_doctors ? `${overviewData.doctors.total_doctors} Doctors` : 'View Details',
      subtext: 'Physician workload & consultation counts'
    },
    {
      id: 'ot',
      title: 'OT Surgeries Summary',
      route: `${basePath}/ot`,
      icon: Syringe,
      color: '#0891b2',
      bgLight: '#ecfeff',
      stat: overviewData?.ot?.surgeries_count ? `${overviewData.ot.surgeries_count} Surgeries` : 'View Details',
      subtext: 'Surgical procedure counts & OT utilization'
    },
    {
      id: 'staff-attendance',
      title: 'Staff Attendance Summary',
      route: `${basePath}/staff-attendance`,
      icon: UserCheck,
      color: '#475569',
      bgLight: '#f8fafc',
      stat: overviewData?.staff_attendance?.total_staff ? `${overviewData.staff_attendance.total_staff} Staff` : 'View Details',
      subtext: 'Department staffing & duty roster metrics'
    }
  ]

  return (
    <DashboardLayout title="Hospital Reports & Analytics Overview">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #3b82f6 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(30, 41, 59, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            📊 Hospital Intelligence • Reports & Analytics Hub
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Hospital Overview Reports Dashboard
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Click on any report card below to open its dedicated drill-down analytics, charts, & PDF/CSV exporter.
          </p>
        </div>
      </div>

      {/* Grid of 10 Clickable Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
        {reportCards.map(card => {
          const IconComponent = card.icon
          return (
            <div
              key={card.id}
              onClick={() => navigate(card.route)}
              style={{
                background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0',
                padding: '1.25rem', cursor: 'pointer', transition: 'all 0.22s ease',
                boxShadow: '0 2px 6px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column',
                justifyContent: 'space-between', position: 'relative', overflow: 'hidden'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.08)'
                e.currentTarget.style.borderColor = card.color
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.02)'
                e.currentTarget.style.borderColor = '#e2e8f0'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: '12px', background: card.bgLight,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <IconComponent size={22} color={card.color} />
                  </div>

                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem',
                    fontWeight: 700, color: card.color, background: card.bgLight,
                    padding: '4px 10px', borderRadius: '12px'
                  }}>
                    View Report <ChevronRight size={14} />
                  </div>
                </div>

                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>
                  {card.title}
                </h3>

                <div style={{ fontSize: '1.4rem', fontWeight: 900, color: card.color, marginBottom: '6px' }}>
                  {isLoading ? '...' : card.stat}
                </div>

                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0, lineHeight: 1.4 }}>
                  {card.subtext}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </DashboardLayout>
  )
}
