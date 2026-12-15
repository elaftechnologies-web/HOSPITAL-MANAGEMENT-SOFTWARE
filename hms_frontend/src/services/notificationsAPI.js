const API_BASE = '/api/v1/notifications'

export async function fetchNotifications(token, unreadOnly = false, category = null) {
  if (!token) return { results: [], count: 0 }
  const params = new URLSearchParams()
  if (unreadOnly) params.append('unread', 'true')
  if (category) params.append('category', category)

  const res = await fetch(`${API_BASE}/?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to fetch notifications')
  return res.json()
}

export async function fetchUnreadCount(token) {
  if (!token) return { unread_count: 0 }
  const res = await fetch(`${API_BASE}/unread-count/`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to fetch unread count')
  return res.json()
}

export async function markNotificationRead(token, notifId) {
  const res = await fetch(`${API_BASE}/${notifId}/read/`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to mark notification read')
  return res.json()
}

export async function markAllNotificationsRead(token) {
  const res = await fetch(`${API_BASE}/mark-all-read/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to mark all notifications read')
  return res.json()
}

export async function fetchNotificationPreferences(token) {
  const res = await fetch(`${API_BASE}/preferences/`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) throw new Error('Failed to fetch notification preferences')
  return res.json()
}

export async function updateNotificationPreferences(token, data) {
  const res = await fetch(`${API_BASE}/preferences/`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  })
  if (!res.ok) throw new Error('Failed to update notification preferences')
  return res.json()
}
