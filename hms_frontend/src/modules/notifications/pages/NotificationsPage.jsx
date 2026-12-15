import React, { useState, useEffect, useCallback } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { selectAccessToken } from '../../auth/store/authSlice'
import { selectNotifications, markReadLocal, markAllReadLocal } from '../../../store/notificationsSlice'
import { fetchNotifications, markNotificationRead, markAllNotificationsRead } from '../../../services/notificationsAPI'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Bell, CheckCheck, Filter, RefreshCw, ExternalLink,
  FlaskConical, Pill, Calendar, CreditCard, Ambulance, Droplets,
  Scan, Syringe, BedDouble, UserCheck, ShieldCheck, Activity, Search
} from 'lucide-react'

const CATEGORIES = [
  { key: 'all', label: 'All Categories' },
  { key: 'lab', label: 'Laboratory', icon: FlaskConical },
  { key: 'pharmacy', label: 'Pharmacy', icon: Pill },
  { key: 'appointment', label: 'Appointments', icon: Calendar },
  { key: 'billing', label: 'Billing', icon: CreditCard },
  { key: 'emergency', label: 'Emergency', icon: Ambulance },
  { key: 'blood_bank', label: 'Blood Bank', icon: Droplets },
  { key: 'radiology', label: 'Radiology', icon: Scan },
  { key: 'ot', label: 'Operation Theatre', icon: Syringe },
  { key: 'ipd', label: 'Inpatient (IPD)', icon: BedDouble },
  { key: 'hr', label: 'HR / Payroll', icon: UserCheck },
  { key: 'admin', label: 'Admin Alerts', icon: ShieldCheck },
]

const CATEGORY_ICONS = {
  lab: FlaskConical, pharmacy: Pill, appointment: Calendar,
  billing: CreditCard, emergency: Ambulance, blood_bank: Droplets,
  radiology: Scan, ot: Syringe, ipd: BedDouble, hr: UserCheck,
  admin: ShieldCheck, system: Activity,
}

export default function NotificationsPage() {
  const token = useSelector(selectAccessToken)
  const reduxNotifications = useSelector(selectNotifications)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('all') // 'all' | 'unread'
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedPriority, setSelectedPriority] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [notificationsList, setNotificationsList] = useState([])

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchNotifications(
        token,
        activeTab === 'unread',
        selectedCategory === 'all' ? null : selectedCategory
      )
      setNotificationsList(data.results || data || [])
    } catch {
      toast.error('Failed to load notifications')
      setNotificationsList(reduxNotifications)
    } finally {
      setLoading(false)
    }
  }, [token, activeTab, selectedCategory, reduxNotifications])

  useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  const handleMarkRead = async (id) => {
    dispatch(markReadLocal(id))
    setNotificationsList((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    )
    try {
      await markNotificationRead(token, id)
    } catch {
      toast.error('Failed to mark notification read')
    }
  }

  const handleMarkAllRead = async () => {
    dispatch(markAllReadLocal())
    setNotificationsList((prev) => prev.map((n) => ({ ...n, is_read: true })))
    try {
      await markAllNotificationsRead(token)
      toast.success('All notifications marked as read')
    } catch {
      toast.error('Failed to mark all read')
    }
  }

  const handleItemClick = (notif) => {
    if (!notif.is_read) {
      handleMarkRead(notif.id)
    }
    if (notif.link) {
      navigate(notif.link)
    }
  }

  // Client-side filtering
  const filteredList = notificationsList.filter((notif) => {
    if (selectedPriority !== 'all' && notif.priority !== selectedPriority) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const titleMatch = notif.title.toLowerCase().includes(q)
      const msgMatch = notif.message.toLowerCase().includes(q)
      if (!titleMatch && !msgMatch) return false
    }
    return true
  })

  return (
    <div className="page-container" style={{ maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
            }}
          >
            <Bell size={22} color="#fff" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700 }}>Notifications Center</h1>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary, #64748b)' }}>
              Real-time alerts & operational notifications across all hospital departments
            </p>
          </div>
        </div>

        <button
          onClick={handleMarkAllRead}
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}
        >
          <CheckCheck size={16} /> Mark all as read
        </button>
      </div>

      {/* Filter Controls Bar */}
      <div
        className="card"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Status Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--color-bg-secondary, #f1f5f9)', padding: '4px', borderRadius: '8px' }}>
          <button
            onClick={() => setActiveTab('all')}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              border: 'none',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              background: activeTab === 'all' ? 'var(--color-bg-surface, #ffffff)' : 'transparent',
              color: activeTab === 'all' ? 'var(--color-primary, #3b82f6)' : 'var(--color-text-secondary, #64748b)',
              boxShadow: activeTab === 'all' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
            }}
          >
            All
          </button>
          <button
            onClick={() => setActiveTab('unread')}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              border: 'none',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              background: activeTab === 'unread' ? 'var(--color-bg-surface, #ffffff)' : 'transparent',
              color: activeTab === 'unread' ? 'var(--color-primary, #3b82f6)' : 'var(--color-text-secondary, #64748b)',
              boxShadow: activeTab === 'unread' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
            }}
          >
            Unread
          </button>
        </div>

        {/* Category & Priority Selectors */}
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{
              padding: '0.5rem 0.875rem',
              borderRadius: '8px',
              border: '1px solid var(--color-border-subtle, #cbd5e1)',
              background: 'var(--color-bg-surface, #ffffff)',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            style={{
              padding: '0.5rem 0.875rem',
              borderRadius: '8px',
              border: '1px solid var(--color-border-subtle, #cbd5e1)',
              background: 'var(--color-bg-surface, #ffffff)',
              fontSize: '0.82rem',
              fontWeight: 600,
            }}
          >
            <option value="all">All Priorities</option>
            <option value="critical">🔴 Critical</option>
            <option value="urgent">🟠 Urgent</option>
            <option value="normal">🔵 Normal</option>
          </select>

          <button
            onClick={loadNotifications}
            className="btn btn-ghost btn-icon"
            title="Refresh"
            style={{ padding: '8px' }}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Main List Card */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
            <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite' }} />
            <p style={{ marginTop: '0.75rem', fontSize: '0.9rem' }}>Loading notifications...</p>
          </div>
        ) : filteredList.length === 0 ? (
          <div style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--color-text-muted, #64748b)' }}>
            <Bell size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem' }}>No notifications found</h3>
            <p style={{ margin: 0, fontSize: '0.85rem' }}>
              You don't have any notifications matching the current filters.
            </p>
          </div>
        ) : (
          <div>
            {filteredList.map((notif, idx) => {
              const IconComp = CATEGORY_ICONS[notif.category] || Activity
              const isCritical = notif.priority === 'critical'
              const isUrgent = notif.priority === 'urgent'

              let badgeBg = 'rgba(59, 130, 246, 0.12)'
              let badgeColor = '#2563eb'
              if (isCritical) {
                badgeBg = 'rgba(239, 68, 68, 0.15)'
                badgeColor = '#dc2626'
              } else if (isUrgent) {
                badgeBg = 'rgba(245, 158, 11, 0.15)'
                badgeColor = '#d97706'
              }

              return (
                <div
                  key={notif.id}
                  onClick={() => handleItemClick(notif)}
                  style={{
                    padding: '1.25rem 1.5rem',
                    borderBottom: idx === filteredList.length - 1 ? 'none' : '1px solid var(--color-border-subtle, rgba(0,0,0,0.06))',
                    background: notif.is_read
                      ? 'transparent'
                      : (isCritical ? 'rgba(239, 68, 68, 0.03)' : 'rgba(59, 130, 246, 0.03)'),
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-bg-hover, rgba(0,0,0,0.03))')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = notif.is_read ? 'transparent' : (isCritical ? 'rgba(239, 68, 68, 0.03)' : 'rgba(59, 130, 246, 0.03)'))}
                >
                  {/* Category Icon */}
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 10,
                      background: badgeBg,
                      color: badgeColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <IconComp size={20} />
                  </div>

                  {/* Body */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.35rem' }}>
                      <span
                        style={{
                          fontWeight: notif.is_read ? 600 : 700,
                          fontSize: '0.95rem',
                          color: isCritical ? '#dc2626' : 'var(--color-text-primary, #0f172a)',
                        }}
                      >
                        {isCritical && '🚨 '}
                        {notif.title}
                      </span>

                      {/* Priority Tag */}
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '99px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          background: badgeBg,
                          color: badgeColor,
                        }}
                      >
                        {notif.priority}
                      </span>

                      {/* Category Tag */}
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '99px',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          background: 'var(--color-bg-secondary, #f1f5f9)',
                          color: 'var(--color-text-secondary, #64748b)',
                          textTransform: 'capitalize',
                        }}
                      >
                        {notif.category.replace('_', ' ')}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary, #475569)', lineHeight: 1.45 }}>
                      {notif.message}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--color-text-muted, #94a3b8)' }}>
                      <span>{new Date(notif.created_at).toLocaleString()}</span>
                      {notif.link && (
                        <span style={{ color: 'var(--color-primary, #3b82f6)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          View record <ExternalLink size={12} />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  {!notif.is_read && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleMarkRead(notif.id)
                      }}
                      title="Mark as read"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--color-text-muted, #94a3b8)',
                        cursor: 'pointer',
                        padding: '4px',
                      }}
                    >
                      <CheckCheck size={18} />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
