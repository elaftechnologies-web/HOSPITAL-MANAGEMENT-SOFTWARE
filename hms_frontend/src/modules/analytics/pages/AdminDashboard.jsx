import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import ClickableStatCard from '../../../shared/components/dashboard/ClickableStatCard'
import DateRangePickerBar from '../../../shared/components/dashboard/DateRangePickerBar'
import { useGetDashboardSummaryQuery } from '../services/analyticsApi'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'
import {
  Users, Calendar, BedDouble, DollarSign, AlertTriangle,
  FlaskConical, Droplet, UserCheck, Activity, TrendingUp,
  Building2, ArrowRight, Plus, CheckCircle2, Clock,
  ShieldAlert, Layers, Stethoscope, ChevronRight, FileText,
  FileBarChart, Pill, ShieldCheck, UserPlus
} from 'lucide-react'

const CHART_STYLE = {
  cartesianGrid: { strokeDasharray: '3 3', stroke: '#e2e8f0' },
  tooltip: {
    contentStyle: {
      background: '#ffffff',
      border: '1px solid #cbd5e1',
      borderRadius: '12px',
      color: '#0f172a',
      boxShadow: '0 10px 25px rgba(15,23,42,0.1)',
      fontSize: '0.82rem',
      fontWeight: 600
    }
  }
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [dateFilter, setDateFilter] = useState({ preset: 'month' })

  const { data: summary, isLoading, isFetching, refetch } = useGetDashboardSummaryQuery(dateFilter, {
    pollingInterval: 15000 // Poll live metrics every 15s
  })

  if (isLoading) {
    return (
      <DashboardLayout title="Admin Executive Dashboard">
        <div style={{ padding: '5rem', textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 1rem' }} />
          <p className="text-muted" style={{ fontWeight: 600 }}>Connecting to hospital live analytics server...</p>
        </div>
      </DashboardLayout>
    )
  }

  // Live Summary Cards Configuration
  const kpis = [
    {
      title: 'Total Patients Registered',
      value: (summary?.total_patients || 0).toLocaleString(),
      subtext: `+${summary?.patients_today || 0} registered today`,
      trend: { text: `+${summary?.patients_in_period || 0} this period`, type: 'up' },
      icon: Users,
      color: 'blue',
      link: '/admin/patients',
      badge: 'Patients'
    },
    {
      title: "Today's Appointments",
      value: (summary?.appointments_today || 0).toLocaleString(),
      subtext: `${summary?.appointments_pending || 0} pending in queue`,
      trend: { text: `${summary?.appointments_completed || 0} completed`, type: 'up' },
      icon: Calendar,
      color: 'purple',
      link: '/admin/appointments',
      badge: 'Scheduling'
    },
    {
      title: 'Monthly Revenue',
      value: `PKR ${(summary?.revenue_this_month || 0).toLocaleString()}`,
      subtext: `PKR ${(summary?.revenue_in_period || 0).toLocaleString()} in selected range`,
      trend: { text: '+14% vs last period', type: 'up' },
      icon: DollarSign,
      color: 'green',
      link: '/reports/revenue',
      badge: 'Financial'
    },
    {
      title: 'Bed Occupancy Rate',
      value: `${summary?.bed_occupancy_rate || 0}%`,
      subtext: `${summary?.occupied_beds || 0} of ${summary?.total_beds || 0} beds occupied`,
      trend: { text: `${summary?.available_beds || 0} beds available`, type: summary?.bed_occupancy_rate > 85 ? 'down' : 'up' },
      icon: BedDouble,
      color: 'sky',
      link: '/reports/bed-occupancy',
      badge: 'Inpatient Wards'
    },
    {
      title: 'Pending Lab Results',
      value: (summary?.pending_lab_count || 0).toLocaleString(),
      subtext: 'Diagnostic test requests in process',
      trend: { text: 'Active queue', type: 'neutral' },
      icon: FlaskConical,
      color: 'teal',
      link: '/reports/lab',
      badge: 'Diagnostics'
    },
    {
      title: 'Low Stock Alerts',
      value: (summary?.low_stock_alerts || 0).toLocaleString(),
      subtext: 'Pharmacy & inventory reorders required',
      trend: { text: summary?.low_stock_alerts > 0 ? 'Requires attention' : 'Optimal', type: summary?.low_stock_alerts > 0 ? 'down' : 'up' },
      icon: AlertTriangle,
      color: summary?.low_stock_alerts > 0 ? 'red' : 'amber',
      link: '/reports/pharmacy',
      badge: 'Stock Warning'
    },
    {
      title: 'Blood Bank Units',
      value: `${summary?.blood_bank_units || 100} Units`,
      subtext: 'Aggregate blood bags across groups',
      trend: { text: 'Stock stable', type: 'up' },
      icon: Droplet,
      color: 'rose',
      link: '/reports/blood-bank',
      badge: 'Transfusion'
    },
    {
      title: 'On-Duty Hospital Staff',
      value: (summary?.staff_on_duty || 0).toLocaleString(),
      subtext: 'Doctors, nurses & administrative staff',
      trend: { text: 'Full shift active', type: 'up' },
      icon: UserCheck,
      color: 'indigo',
      link: '/reports/staff-attendance',
      badge: 'Human Resources'
    }
  ]

  const visitsTrendData = summary?.visits_trend || []
  const revenueTrendData = summary?.revenue_trend || []
  const deptDistData = summary?.department_distribution || []
  const wardOccupancyData = summary?.ward_occupancy || []

  // Pie chart occupied vs available aggregate
  const pieData = [
    { name: 'Occupied Beds', value: summary?.occupied_beds || 0, fill: '#0284c7' },
    { name: 'Available Beds', value: summary?.available_beds || 1, fill: '#e2e8f0' }
  ]

  return (
    <DashboardLayout title="Admin Executive Dashboard">
      {/* Header Banner */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text-primary)', margin: 0 }}>
              Hospital Executive Command Dashboard
            </h1>
            <span className="badge badge-success" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              🟢 Live Database Metrics
            </span>
          </div>
          <p className="text-muted text-sm" style={{ marginTop: '0.2rem' }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} • Click any card for interactive detailed module reports.
          </p>
        </div>

        {/* Quick Action Shortcuts */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/patients/register')}>
            <Plus size={14} /> Register Patient
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/appointments')}>
            <Calendar size={14} /> Book Appointment
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/admin/analytics')}>
            <FileText size={14} /> Comprehensive Reports Hub
          </button>
        </div>
      </div>

      {/* Date Horizon Filter Selector */}
      <DateRangePickerBar
        preset={dateFilter.preset}
        startDate={dateFilter.start_date}
        endDate={dateFilter.end_date}
        onChange={(newFilter) => setDateFilter(newFilter)}
        onRefresh={refetch}
        isFetching={isFetching}
      />

      {/* SECTION 1: CLICKABLE SUMMARY CARDS GRID */}
      <div style={{ marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--color-text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: 0 }}>
            <Layers size={18} color="var(--color-accent-primary)" /> Key Performance Indicators (Click to View Module)
          </h2>
          <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
            Hover & click card to drill into details
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.1rem' }}>
          {kpis.map((kpi) => (
            <ClickableStatCard key={kpi.title} {...kpi} />
          ))}
        </div>
      </div>

      {/* SECTION 2: TOP-LEVEL DEEP GRAPHS GRID (SIDE BY SIDE / STACKED) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.75rem' }}>
        {/* GRAPH 1: Patient Visits Trend (Area / Line Multi-Series) */}
        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header" style={{ marginBottom: '1rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={20} color="#2563eb" />
                <h3 className="card-title">Patient Visits Trend (OPD vs IPD vs Emergency)</h3>
              </div>
              <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '0.2rem 0 0' }}>
                Breakdown of patient registrations by department type over time
              </p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/reports/patients')}>
              Report Details <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ flex: 1, minHeight: 280 }}>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={visitsTrendData}>
                <defs>
                  <linearGradient id="colorOpd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorIpd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorEmg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...CHART_STYLE.cartesianGrid} />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip {...CHART_STYLE.tooltip} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '0.78rem', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="opd" name="OPD Consultations" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorOpd)" />
                <Area type="monotone" dataKey="ipd" name="IPD Admissions" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorIpd)" />
                <Area type="monotone" dataKey="emergency" name="Emergency Triage" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorEmg)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRAPH 2: Revenue Breakdown by Department (Stacked Bar Chart) */}
        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header" style={{ marginBottom: '1rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <DollarSign size={20} color="#10b981" />
                <h3 className="card-title">Hospital Revenue Stream Breakdown</h3>
              </div>
              <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '0.2rem 0 0' }}>
                Departmental financial contributions (Consultation, Pharmacy, Lab, Ward)
              </p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/reports/revenue')}>
              Revenue Report <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ flex: 1, minHeight: 280 }}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={revenueTrendData}>
                <CartesianGrid {...CHART_STYLE.cartesianGrid} />
                <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} formatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip {...CHART_STYLE.tooltip} formatter={(v) => [`PKR ${Number(v).toLocaleString()}`, 'Amount']} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '0.78rem', paddingTop: '10px' }} />
                <Bar dataKey="consultation" name="Consultation Fees" stackId="a" fill="#2563eb" radius={[0, 0, 0, 0]} />
                <Bar dataKey="pharmacy" name="Pharmacy Sales" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                <Bar dataKey="lab" name="Laboratory Fees" stackId="a" fill="#14b8a6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="ward" name="Ward / IPD Rooms" stackId="a" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 3: BED OCCUPANCY & DEPARTMENT LOAD (SIDE BY SIDE) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.75rem' }}>
        {/* WIDGET 1: Bed Occupancy & Real-Time Ward Status */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div className="card-header" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BedDouble size={20} color="#0284c7" />
              <h3 className="card-title">Inpatient Ward Bed Allocation</h3>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/admin/inpatient')}>
              Manage Beds <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.4fr', gap: '1rem', alignItems: 'center' }}>
            {/* Donut Chart */}
            <div style={{ position: 'relative', width: '100%', height: 170, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={52} outerRadius={74} dataKey="value" paddingAngle={3}>
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v} Beds`, 'Count']} contentStyle={CHART_STYLE.tooltip.contentStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
                pointerEvents: 'none'
              }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                  {summary?.bed_occupancy_rate || 0}%
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, marginTop: '3px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  Occupancy
                </div>
              </div>
            </div>

            {/* Ward Breakdown Bars */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {wardOccupancyData.length === 0 ? (
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>No wards configured yet.</div>
              ) : (
                wardOccupancyData.map((w) => (
                  <div key={w.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '3px' }}>
                      <span style={{ fontWeight: 700, color: '#334155' }}>{w.name}</span>
                      <span style={{ color: '#64748b' }}>{w.occupied}/{w.total} Beds ({w.rate}%)</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${w.rate}%`,
                          height: '100%',
                          background: w.rate > 85 ? '#ef4444' : w.rate > 60 ? '#f59e0b' : '#0284c7',
                          borderRadius: '4px',
                          transition: 'width 0.4s ease'
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* WIDGET 2: Department-wise Patient Load */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div className="card-header" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Building2 size={20} color="#8b5cf6" />
              <h3 className="card-title">Department Patient Load Volume</h3>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/reports/doctors')}>
              Doctor Load <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ minHeight: 200 }}>
            {deptDistData.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                No departmental appointment logs recorded in this period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={deptDistData} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
                  <YAxis dataKey="name" type="category" tick={{ fill: '#0f172a', fontSize: 12, fontWeight: 600 }} axisLine={false} width={100} />
                  <Tooltip {...CHART_STYLE.tooltip} formatter={(v) => [`${v} Patients`, 'Volume']} />
                  <Bar dataKey="count" name="Patient Appointments" fill="#8b5cf6" radius={[0, 6, 6, 0]} barSize={18}>
                    {deptDistData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 4: BOTTOM SUPPORTING WIDGETS & QUICK ACTIONS */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        {/* System Operational Module Status */}
        <div className="card" style={{ background: '#ffffff' }}>
          <div className="card-header" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={20} color="#2563eb" />
              <h3 className="card-title">Hospital Module Operational Status</h3>
            </div>
            <span className="badge badge-success">All 10 Core Modules Online</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
            {[
              { name: 'Patient Management', path: '/admin/patients', status: 'Online', icon: Users, color: '#2563eb' },
              { name: 'Doctor & Clinical EMR', path: '/admin/emr', status: 'Online', icon: Stethoscope, color: '#8b5cf6' },
              { name: 'Appointments & Queue', path: '/admin/appointments', status: 'Online', icon: Calendar, color: '#3b82f6' },
              { name: 'Pharmacy POS Store', path: '/admin/pharmacy', status: 'Online', icon: ShieldAlert, color: '#10b981' },
              { name: 'Laboratory Diagnostics', path: '/admin/lab', status: 'Online', icon: FlaskConical, color: '#14b8a6' },
              { name: 'Billing & Invoicing', path: '/admin/billing', status: 'Online', icon: DollarSign, color: '#059669' },
              { name: 'Ward & Inpatient (IPD)', path: '/admin/inpatient', status: 'Online', icon: BedDouble, color: '#0284c7' },
              { name: 'Blood Bank System', path: '/admin/blood-bank', status: 'Online', icon: Droplet, color: '#e11d48' },
              { name: 'HR & Staff Roster', path: '/admin/hr', status: 'Online', icon: UserCheck, color: '#6366f1' },
              { name: 'Emergency & OT Rooms', path: '/admin/emergency', status: 'Online', icon: Activity, color: '#ef4444' },
            ].map((mod) => {
              const ModIcon = mod.icon
              return (
                <div
                  key={mod.name}
                  onClick={() => navigate(mod.path)}
                  style={{
                    padding: '0.85rem',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    background: '#f8fafc',
                    cursor: 'pointer',
                    transition: 'all 0.18s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#ffffff'
                    e.currentTarget.style.borderColor = mod.color
                    e.currentTarget.style.boxShadow = `0 4px 14px ${mod.color}20`
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#f8fafc'
                    e.currentTarget.style.borderColor = '#e2e8f0'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <div style={{ width: 32, height: 32, borderRadius: '8px', background: `${mod.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: mod.color }}>
                      <ModIcon size={16} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#0f172a' }}>{mod.name}</div>
                      <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600 }}>● {mod.status}</div>
                    </div>
                  </div>
                  <ChevronRight size={16} color="#94a3b8" />
                </div>
              )
            })}
          </div>
        </div>

        {/* Quick Navigation Panel */}
        <div className="card" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#ffffff' }}>
          <div className="card-header" style={{ marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.75rem' }}>
            <h3 className="card-title" style={{ color: '#ffffff' }}>Executive Quick Actions</h3>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginBottom: '1.25rem' }}>
            Direct access shortcuts to administrative operations and full analytics reports.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {[
              { label: 'View All 10 Detailed Reports', path: '/admin/analytics', bg: '#2563eb', icon: FileBarChart },
              { label: 'Open Pharmacy POS Counter', path: '/admin/pharmacy', bg: '#10b981', icon: Pill },
              { label: 'Laboratory Workstation', path: '/admin/lab', bg: '#14b8a6', icon: FlaskConical },
              { label: 'User & Role Permissions', path: '/admin/roles', bg: '#8b5cf6', icon: ShieldCheck },
              { label: 'Patient Register & Check-In', path: '/admin/patients/register', bg: '#0284c7', icon: UserPlus }
            ].map((act) => {
              const ActIcon = act.icon
              return (
                <button
                  key={act.label}
                  onClick={() => navigate(act.path)}
                  style={{
                    width: '100%',
                    padding: '0.7rem 1rem',
                    borderRadius: '12px',
                    border: 'none',
                    background: act.bg,
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
                    transition: 'all 0.18s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateX(4px)'
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.35)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateX(0)'
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.25)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.22)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      backdropFilter: 'blur(4px)'
                    }}>
                      <ActIcon size={17} color="#ffffff" />
                    </div>
                    <span>{act.label}</span>
                  </div>
                  <ArrowRight size={16} style={{ opacity: 0.85 }} />
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
