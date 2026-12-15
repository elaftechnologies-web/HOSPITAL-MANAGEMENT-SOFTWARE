import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { selectNotifications, markReadLocal, markAllReadLocal } from '../../../store/notificationsSlice'
import { selectAccessToken } from '../../../modules/auth/store/authSlice'
import { markNotificationRead, markAllNotificationsRead } from '../../../services/notificationsAPI'
import {
  FlaskConical, Pill, Calendar, CreditCard, Ambulance, Droplets,
  Scan, Syringe, BedDouble, UserCheck, ShieldCheck, Activity, CheckCheck,
  ExternalLink, BellOff
} from 'lucide-react'

const CATEGORY_ICONS = {
  lab: FlaskConical,
  pharmacy: Pill,
  appointment: Calendar,
  billing: CreditCard,
  emergency: Ambulance,
  blood_bank: Droplets,
  radiology: Scan,
  ot: Syringe,
  ipd: BedDouble,
  hr: UserCheck,
  admin: ShieldCheck,
  system: Activity,
}

export default function NotificationDropdown({ onClose, onMarkAllRead, onMarkRead }) {
  const notifications = useSelector(selectNotifications)
  const token = useSelector(selectAccessToken)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handleItemClick = async (notif) => {
    if (!notif.is_read) {
      dispatch(markReadLocal(notif.id))
      if (onMarkRead) onMarkRead(notif.id)
      try {
        await markNotificationRead(token, notif.id)
      } catch (e) {
        console.error(e)
      }
    }
    onClose()
    if (notif.link) {
      navigate(notif.link)
    }
  }

  const handleMarkAllRead = async () => {
    dispatch(markAllReadLocal())
    if (onMarkAllRead) onMarkAllRead()
    try {
      await markAllNotificationsRead(token)
    } catch (e) {
      console.error(e)
    }
  }

  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const now = new Date()
    const diffSecs = Math.floor((now - date) / 1000)
    if (diffSecs < 60) return 'Just now'
    if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`
    if (diffSecs < 86400) return `${Math.floor(diffSecs / 3600)}h ago`
    return `${Math.floor(diffSecs / 86400)}d ago`
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        right: 0,
        width: '380px',
        maxHeight: '520px',
        background: 'var(--color-bg-surface, #ffffff)',
        border: '1px solid var(--color-border-subtle, rgba(0,0,0,0.12))',
        borderRadius: '12px',
        boxShadow: '0 12px 32px rgba(0,0,0,0.18)',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--color-border-subtle, rgba(0,0,0,0.08))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--color-bg-secondary, #f8fafc)',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--color-text-primary, #0f172a)' }}>
          Notifications
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            onClick={handleMarkAllRead}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-primary, #3b82f6)',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <CheckCheck size={14} />
            Mark all read
          </button>
        </div>
      </div>

      {/* Notification List */}
      <div style={{ overflowY: 'auto', flex: 1 }}>
        {notifications.length === 0 ? (
          <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--color-text-muted, #64748b)' }}>
            <BellOff size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
            <div style={{ fontSize: '0.85rem' }}>No notifications yet</div>
          </div>
        ) : (
          notifications.slice(0, 15).map((notif) => {
            const IconComp = CATEGORY_ICONS[notif.category] || Activity
            const isCritical = notif.priority === 'critical'
            const isUrgent = notif.priority === 'urgent'

            let iconBg = 'rgba(59, 130, 246, 0.12)'
            let iconColor = '#3b82f6'
            if (isCritical) {
              iconBg = 'rgba(239, 68, 68, 0.15)'
              iconColor = '#ef4444'
            } else if (isUrgent) {
              iconBg = 'rgba(245, 158, 11, 0.15)'
              iconColor = '#f59e0b'
            }

            return (
              <div
                key={notif.id}
                onClick={() => handleItemClick(notif)}
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--color-border-subtle, rgba(0,0,0,0.05))',
                  background: notif.is_read
                    ? 'transparent'
                    : (isCritical ? 'rgba(239, 68, 68, 0.04)' : 'rgba(59, 130, 246, 0.04)'),
                  cursor: 'pointer',
                  display: 'flex',
                  gap: '12px',
                  alignItems: 'flex-start',
                  transition: 'background 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--color-bg-hover, rgba(0,0,0,0.03))')}
                onMouseLeave={(e) => (e.currentTarget.style.background = notif.is_read ? 'transparent' : (isCritical ? 'rgba(239, 68, 68, 0.04)' : 'rgba(59, 130, 246, 0.04)'))}
              >
                {/* Icon */}
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: iconBg,
                    color: iconColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  <IconComp size={18} />
                </div>

                {/* Content */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '6px',
                      marginBottom: '2px',
                    }}
                  >
                    <span
                      style={{
                        fontWeight: notif.is_read ? 600 : 700,
                        fontSize: '0.84rem',
                        color: isCritical ? '#dc2626' : 'var(--color-text-primary, #0f172a)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isCritical && '🚨 '}
                      {notif.title}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted, #94a3b8)', flexShrink: 0 }}>
                      {formatTimeAgo(notif.created_at)}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--color-text-secondary, #475569)',
                      lineHeight: 1.35,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {notif.message}
                  </div>
                </div>

                {/* Unread Indicator */}
                {!notif.is_read && (
                  <div
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: isCritical ? '#ef4444' : '#3b82f6',
                      flexShrink: 0,
                      marginTop: '6px',
                    }}
                  />
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '10px 16px',
          borderTop: '1px solid var(--color-border-subtle, rgba(0,0,0,0.08))',
          textAlign: 'center',
          background: 'var(--color-bg-secondary, #f8fafc)',
        }}
      >
        <button
          onClick={() => {
            onClose()
            navigate('/notifications')
          }}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--color-primary, #3b82f6)',
            fontSize: '0.82rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          View all notifications <ExternalLink size={13} />
        </button>
      </div>
    </div>
  )
}
