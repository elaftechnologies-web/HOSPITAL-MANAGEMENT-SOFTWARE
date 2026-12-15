import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  notifications: [],
  unreadCount: 0,
  wsConnected: false,
  filter: 'all', // 'all' | 'unread' | category
}

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    setInitialData: (state, action) => {
      state.unreadCount = action.payload.unread_count || 0
      state.notifications = action.payload.notifications || []
    },
    addNotification: (state, action) => {
      const exists = state.notifications.some(n => n.id === action.payload.id)
      if (!exists) {
        state.notifications.unshift(action.payload)
        if (!action.payload.is_read) {
          state.unreadCount += 1
        }
      }
    },
    setUnreadCount: (state, action) => {
      state.unreadCount = action.payload
    },
    markReadLocal: (state, action) => {
      const id = action.payload
      const target = state.notifications.find(n => n.id === id)
      if (target && !target.is_read) {
        target.is_read = true
        state.unreadCount = Math.max(0, state.unreadCount - 1)
      }
    },
    markAllReadLocal: (state) => {
      state.notifications.forEach(n => {
        n.is_read = true
      })
      state.unreadCount = 0
    },
    setWsConnected: (state, action) => {
      state.wsConnected = action.payload
    },
    setFilter: (state, action) => {
      state.filter = action.payload
    },
  },
})

export const {
  setInitialData,
  addNotification,
  setUnreadCount,
  markReadLocal,
  markAllReadLocal,
  setWsConnected,
  setFilter,
} = notificationsSlice.actions

export const selectNotifications = (state) => state.notifications.notifications
export const selectUnreadCount   = (state) => state.notifications.unreadCount
export const selectWsConnected  = (state) => state.notifications.wsConnected
export const selectFilter       = (state) => state.notifications.filter

export default notificationsSlice.reducer
