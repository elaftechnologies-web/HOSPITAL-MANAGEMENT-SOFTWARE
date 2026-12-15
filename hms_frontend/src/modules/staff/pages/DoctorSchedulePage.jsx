import { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import toast from 'react-hot-toast'
import {
  Calendar,
  Clock,
  UserCheck,
  Save,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sparkles
} from 'lucide-react'

const DEFAULT_SCHEDULES = [
  { day: 'Monday', day_code: 0, start_time: '09:00', end_time: '13:00', max_patients: 25, slot_duration: 15, is_active: true },
  { day: 'Tuesday', day_code: 1, start_time: '09:00', end_time: '13:00', max_patients: 25, slot_duration: 15, is_active: true },
  { day: 'Wednesday', day_code: 2, start_time: '09:00', end_time: '13:00', max_patients: 20, slot_duration: 15, is_active: true },
  { day: 'Thursday', day_code: 3, start_time: '09:00', end_time: '13:00', max_patients: 25, slot_duration: 15, is_active: true },
  { day: 'Friday', day_code: 4, start_time: '09:00', end_time: '12:30', max_patients: 15, slot_duration: 15, is_active: true },
  { day: 'Saturday', day_code: 5, start_time: '10:00', end_time: '14:00', max_patients: 15, slot_duration: 20, is_active: true },
  { day: 'Sunday', day_code: 6, start_time: '00:00', end_time: '00:00', max_patients: 0, slot_duration: 15, is_active: false },
]

export default function DoctorSchedulePage() {
  const [schedules, setSchedules] = useState(DEFAULT_SCHEDULES)

  const handleToggleActive = (index) => {
    const updated = [...schedules]
    updated[index].is_active = !updated[index].is_active
    setSchedules(updated)
  }

  const handleChangeField = (index, field, value) => {
    const updated = [...schedules]
    updated[index][field] = value
    setSchedules(updated)
  }

  const handleApplyPreset = (presetType) => {
    let updated = [...schedules]
    if (presetType === 'morning') {
      updated = updated.map((s, i) => i < 6 ? { ...s, start_time: '09:00', end_time: '13:00', is_active: true } : s)
      toast.success('Applied Morning OPD Timetable (09:00 - 13:00)')
    } else if (presetType === 'evening') {
      updated = updated.map((s, i) => i < 6 ? { ...s, start_time: '17:00', end_time: '21:00', is_active: true } : s)
      toast.success('Applied Evening Clinic Timetable (17:00 - 21:00)')
    } else if (presetType === 'reset') {
      updated = JSON.parse(JSON.stringify(DEFAULT_SCHEDULES))
      toast.success('Reset timetable to standard clinic defaults')
    }
    setSchedules(updated)
  }

  const handleSaveSchedule = (e) => {
    e.preventDefault()
    toast.success('Doctor OPD Duty Schedule saved & activated successfully!')
  }

  return (
    <DashboardLayout title="Doctor OPD Duty Schedule & Roster">
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
            Weekly OPD Consultation Timetable
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            Configure your active OPD consultation days, hours, slot duration, and daily patient capacity
          </p>
        </div>

        {/* Quick Presets */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => handleApplyPreset('morning')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--color-border)' }}
          >
            <Sparkles size={14} color="#00c79f" /> Morning Shift (9AM - 1PM)
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => handleApplyPreset('evening')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--color-border)' }}
          >
            <Clock size={14} color="#6366f1" /> Evening Shift (5PM - 9PM)
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => handleApplyPreset('reset')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--color-border)' }}
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveSchedule}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
          {schedules.map((sch, idx) => (
            <div
              key={sch.day}
              className="card"
              style={{
                padding: '1.25rem',
                borderLeft: sch.is_active ? '4px solid #16a34a' : '4px solid var(--color-border)',
                opacity: sch.is_active ? 1 : 0.75,
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minWidth: '150px' }}>
                  <Calendar size={20} color={sch.is_active ? '#16a34a' : 'var(--color-text-muted)'} />
                  <div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 700 }}>{sch.day}</div>
                    <div style={{ fontSize: '0.75rem', color: sch.is_active ? '#16a34a' : 'var(--color-text-muted)', fontWeight: 600 }}>
                      {sch.is_active ? 'Active Consultation Day' : 'Day Off / Off Duty'}
                    </div>
                  </div>
                </div>

                {sch.is_active && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Clock size={16} color="var(--color-text-muted)" />
                      <div className="form-group" style={{ margin: 0 }}>
                        <label style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', display: 'block' }}>Start Time</label>
                        <input
                          type="time"
                          className="form-control"
                          value={sch.start_time}
                          onChange={(e) => handleChangeField(idx, 'start_time', e.target.value)}
                          style={{ padding: '4px 8px', fontSize: '0.85rem' }}
                        />
                      </div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>to</span>
                      <div className="form-group" style={{ margin: 0 }}>
                        <label style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', display: 'block' }}>End Time</label>
                        <input
                          type="time"
                          className="form-control"
                          value={sch.end_time}
                          onChange={(e) => handleChangeField(idx, 'end_time', e.target.value)}
                          style={{ padding: '4px 8px', fontSize: '0.85rem' }}
                        />
                      </div>
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', display: 'block' }}>Slot Duration</label>
                      <select
                        className="form-control"
                        value={sch.slot_duration}
                        onChange={(e) => handleChangeField(idx, 'slot_duration', parseInt(e.target.value))}
                        style={{ padding: '4px 8px', fontSize: '0.85rem' }}
                      >
                        <option value={10}>10 Mins</option>
                        <option value={15}>15 Mins</option>
                        <option value={20}>20 Mins</option>
                        <option value={30}>30 Mins</option>
                      </select>
                    </div>

                    <div className="form-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', display: 'block' }}>Max Patients</label>
                      <input
                        type="number"
                        className="form-control"
                        value={sch.max_patients}
                        onChange={(e) => handleChangeField(idx, 'max_patients', parseInt(e.target.value) || 0)}
                        style={{ padding: '4px 8px', width: '80px', fontSize: '0.85rem' }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleToggleActive(idx)}
                  className={`btn btn-sm ${sch.is_active ? 'btn-ghost' : 'btn-primary'}`}
                  style={{ fontSize: '0.8rem' }}
                >
                  {sch.is_active ? 'Set Off Duty' : 'Enable Schedule'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'right' }}>
          <button type="submit" className="btn btn-primary btn-lg" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <Save size={18} /> Save & Activate Schedule
          </button>
        </div>
      </form>
    </DashboardLayout>
  )
}
