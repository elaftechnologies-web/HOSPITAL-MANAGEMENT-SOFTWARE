import React, { useState } from 'react'
import { Calendar, Filter, RefreshCw, Clock } from 'lucide-react'

const PRESET_OPTIONS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'year', label: 'This Year' },
  { key: 'custom', label: 'Custom Range' },
]

export default function DateRangePickerBar({
  preset = 'month',
  startDate,
  endDate,
  onChange,
  onRefresh,
  isFetching
}) {
  const [activePreset, setActivePreset] = useState(preset)
  const [customStart, setCustomStart] = useState(startDate || '')
  const [customEnd, setCustomEnd] = useState(endDate || '')
  const [showCustom, setShowCustom] = useState(preset === 'custom')

  const handlePresetSelect = (key) => {
    setActivePreset(key)
    if (key === 'custom') {
      setShowCustom(true)
    } else {
      setShowCustom(false)
      if (onChange) {
        onChange({ preset: key, start_date: undefined, end_date: undefined })
      }
    }
  }

  const handleCustomApply = (e) => {
    e.preventDefault()
    if (onChange && customStart && customEnd) {
      onChange({ preset: 'custom', start_date: customStart, end_date: customEnd })
    }
  }

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '14px',
        padding: '0.75rem 1.25rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: '0 2px 10px rgba(15,23,42,0.03)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: '8px',
            background: 'rgba(37,99,235,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#2563eb'
          }}
        >
          <Calendar size={18} />
        </div>
        <div>
          <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>Date Filter Horizon</span>
          <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block' }}>Update dashboard metrics & graphs in real-time</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', background: '#f8fafc', padding: '4px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
          {PRESET_OPTIONS.map((opt) => {
            const isSelected = activePreset === opt.key
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handlePresetSelect(opt.key)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.8rem',
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
                  background: isSelected ? '#2563eb' : 'transparent',
                  color: isSelected ? '#ffffff' : '#475569',
                  transition: 'all 0.15s ease',
                  boxShadow: isSelected ? '0 2px 8px rgba(37,99,235,0.25)' : 'none'
                }}
              >
                {opt.label}
              </button>
            )
          })}
        </div>

        {showCustom && (
          <form onSubmit={handleCustomApply} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <input
              type="date"
              className="form-control"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              style={{ fontSize: '0.8rem', padding: '4px 8px', height: '32px' }}
              required
            />
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>to</span>
            <input
              type="date"
              className="form-control"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              style={{ fontSize: '0.8rem', padding: '4px 8px', height: '32px' }}
              required
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{ padding: '4px 10px', fontSize: '0.78rem', height: '32px' }}
            >
              Apply
            </button>
          </form>
        )}

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="btn btn-ghost btn-sm"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.78rem',
              height: '34px',
              padding: '0 10px'
            }}
          >
            <RefreshCw size={13} className={isFetching ? 'spin' : ''} />
            {isFetching ? 'Refreshing...' : 'Refresh'}
          </button>
        )}
      </div>
    </div>
  )
}
