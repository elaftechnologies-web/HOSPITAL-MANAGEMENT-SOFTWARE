import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Download, Printer, Calendar } from 'lucide-react'

export default function ReportHeader({
  title,
  subtitle,
  preset,
  onPresetChange,
  startDate,
  endDate,
  onDateChange,
  onExportCSV,
  onExportPDF
}) {
  const navigate = useNavigate()

  return (
    <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.25rem 1.5rem', marginBottom: '1.5rem', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
      {/* Back Link */}
      <div style={{ marginBottom: '0.75rem' }}>
        <button
          onClick={() => navigate('/admin/analytics')}
          style={{
            background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '6px 12px',
            fontSize: '0.82rem', fontWeight: 700, color: '#334155', cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: '6px'
          }}
        >
          <ArrowLeft size={16} /> Back to Reports Overview
        </button>
      </div>

      {/* Main Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>
            {title}
          </h1>
          {subtitle && (
            <p style={{ fontSize: '0.88rem', color: '#64748b', margin: 0 }}>
              {subtitle}
            </p>
          )}
        </div>

        {/* Date Filters & Export Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Preset buttons */}
          <div style={{ display: 'flex', background: '#f8fafc', padding: '3px', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
            {[
              { id: 'today', label: 'Today' },
              { id: 'week', label: 'This Week' },
              { id: 'month', label: 'This Month' },
            ].map(p => (
              <button
                key={p.id}
                onClick={() => onPresetChange && onPresetChange(p.id)}
                style={{
                  padding: '5px 12px', borderRadius: '7px', border: 'none',
                  background: preset === p.id ? '#0f172a' : 'transparent',
                  color: preset === p.id ? '#ffffff' : '#475569',
                  fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer'
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Export Buttons */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={onExportCSV}
              style={{
                padding: '6px 14px', borderRadius: '8px', border: '1px solid #cbd5e1',
                background: '#ffffff', color: '#059669', fontWeight: 700, fontSize: '0.82rem',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <Download size={14} /> Export CSV / Excel
            </button>
            <button
              onClick={onExportPDF}
              style={{
                padding: '6px 14px', borderRadius: '8px', border: 'none',
                background: '#2563eb', color: '#ffffff', fontWeight: 700, fontSize: '0.82rem',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <Printer size={14} /> Export PDF Report
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
