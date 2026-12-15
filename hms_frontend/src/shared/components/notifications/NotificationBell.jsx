import React, { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { selectUnreadCount, selectWsConnected } from '../../../store/notificationsSlice'
import { Bell } from 'lucide-react'
import NotificationDropdown from './NotificationDropdown'

export default function NotificationBell({ onMarkRead, onMarkAllRead }) {
  const unreadCount = useSelector(selectUnreadCount)
  const wsConnected = useSelector(selectWsConnected)
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="btn btn-ghost btn-icon"
        title={wsConnected ? `Notifications (${unreadCount} unread)` : 'Notifications (Connecting...)'}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '8px',
          borderRadius: '8px',
          border: 'none',
          background: isOpen ? 'var(--color-bg-hover, rgba(0,0,0,0.06))' : 'transparent',
          cursor: 'pointer',
          transition: 'all 0.15s ease',
        }}
      >
        <Bell size={20} color="var(--color-text-secondary, #64748b)" />

        {/* Badge */}
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '4px',
              right: '4px',
              minWidth: '18px',
              height: '18px',
              padding: '0 4px',
              borderRadius: '99px',
              background: '#ef4444',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: 1,
              border: '2px solid var(--color-bg-surface, #ffffff)',
              boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)',
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <NotificationDropdown
          onClose={() => setIsOpen(false)}
          onMarkRead={onMarkRead}
          onMarkAllRead={onMarkAllRead}
        />
      )}
    </div>
  )
}
