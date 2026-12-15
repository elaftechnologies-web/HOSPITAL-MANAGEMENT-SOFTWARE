import React, { useEffect, useRef, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { selectAccessToken, selectIsAuthenticated } from '../modules/auth/store/authSlice'
import {
  setInitialData,
  addNotification,
  setUnreadCount,
  setWsConnected,
} from '../store/notificationsSlice'
import { fetchUnreadCount } from '../services/notificationsAPI'
import toast from 'react-hot-toast'

const MAX_WS_RETRIES = 1

export function useNotificationsWS() {
  const token = useSelector(selectAccessToken)
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const dispatch = useDispatch()
  const socketRef = useRef(null)
  const reconnectTimeoutRef = useRef(null)
  const pollingIntervalRef = useRef(null)
  const attemptsRef = useRef(0)
  const isUnmountingRef = useRef(false)

  // Show Toast popup when new notification arrives
  const triggerToast = useCallback((notif) => {
    const { priority, title, message } = notif

    if (priority === 'critical') {
      toast.custom(
        (t) => (
          <div
            style={{
              background: '#ef4444',
              color: '#ffffff',
              padding: '12px 18px',
              borderRadius: '10px',
              boxShadow: '0 8px 24px rgba(239, 68, 68, 0.4)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              border: '2px solid #b91c1c',
              maxWidth: '380px',
              animation: t.visible ? 'fadeIn 0.2s ease' : 'fadeOut 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.9rem' }}>
              <span>🚨 {title}</span>
              <button
                onClick={() => toast.dismiss(t.id)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <div style={{ fontSize: '0.8rem', opacity: 0.95, lineHeight: 1.3 }}>{message}</div>
          </div>
        ),
        { duration: 12000 }
      )
    } else if (priority === 'urgent') {
      toast.custom(
        (t) => (
          <div
            style={{
              background: '#f59e0b',
              color: '#ffffff',
              padding: '10px 16px',
              borderRadius: '8px',
              boxShadow: '0 6px 18px rgba(245, 158, 11, 0.3)',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
              maxWidth: '360px',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>⚠️ {title}</div>
            <div style={{ fontSize: '0.78rem', opacity: 0.95 }}>{message}</div>
          </div>
        ),
        { duration: 6000 }
      )
    } else {
      toast.success(`${title}: ${message}`, { duration: 4000 })
    }
  }, [])

  const connectWS = useCallback(() => {
    // Skip WS connection for demo/mock tokens or unauthenticated sessions
    if (!token || !isAuthenticated || token.startsWith('demo_') || token.includes('vercel')) {
      dispatch(setWsConnected(false))
      return
    }

    if (attemptsRef.current >= MAX_WS_RETRIES) {
      dispatch(setWsConnected(false))
      return
    }

    // Build WS URL directly targeting backend or local proxy
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsHost = window.location.hostname === 'localhost' ? 'localhost:8000' : window.location.host
    const wsUrl = `${protocol}//${wsHost}/ws/notifications/?token=${encodeURIComponent(token)}`

    try {
      const ws = new WebSocket(wsUrl)
      socketRef.current = ws

      ws.onopen = () => {
        dispatch(setWsConnected(true))
        attemptsRef.current = 0
      }

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data)
          if (message.type === 'initial') {
            dispatch(setInitialData(message.data))
          } else if (message.type === 'new_notification') {
            dispatch(addNotification(message.data))
            triggerToast(message.data)
          } else if (message.type === 'unread_count') {
            dispatch(setUnreadCount(message.count))
          }
        } catch {
          // Silent parse error
        }
      }

      ws.onerror = () => {
        dispatch(setWsConnected(false))
      }

      ws.onclose = () => {
        dispatch(setWsConnected(false))
        if (isUnmountingRef.current) return
        attemptsRef.current += 1
      }
    } catch {
      dispatch(setWsConnected(false))
    }
  }, [token, isAuthenticated, dispatch, triggerToast])

  // Polling fallback every 15s to guarantee fresh unread count
  useEffect(() => {
    if (!isAuthenticated || !token) return

    const poll = async () => {
      try {
        const data = await fetchUnreadCount(token)
        if (data && typeof data.unread_count === 'number') {
          dispatch(setUnreadCount(data.unread_count))
        }
      } catch {
        // Ignore polling error gracefully
      }
    }

    poll()
    pollingIntervalRef.current = setInterval(poll, 15000)

    return () => {
      if (pollingIntervalRef.current) clearInterval(pollingIntervalRef.current)
    }
  }, [isAuthenticated, token, dispatch])

  // Connect WS lifecycle
  useEffect(() => {
    isUnmountingRef.current = false
    connectWS()

    return () => {
      isUnmountingRef.current = true
      if (socketRef.current) {
        socketRef.current.close()
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
    }
  }, [connectWS])

  return {
    markReadViaWS: (id) => {
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ type: 'mark_read', notification_id: id }))
      }
    },
    markAllReadViaWS: () => {
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ type: 'mark_all_read' }))
      }
    },
  }
}
