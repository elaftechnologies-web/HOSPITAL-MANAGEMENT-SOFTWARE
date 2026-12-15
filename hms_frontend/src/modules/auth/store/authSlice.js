import { createSlice } from '@reduxjs/toolkit'

const TOKEN_KEY    = 'hms_access_token'
const REFRESH_KEY  = 'hms_refresh_token'
const USER_KEY     = 'hms_user'
const PERMS_KEY    = 'hms_permissions'

const loadFromStorage = () => {
  try {
    return {
      accessToken:  localStorage.getItem(TOKEN_KEY),
      refreshToken: localStorage.getItem(REFRESH_KEY),
      user:         JSON.parse(localStorage.getItem(USER_KEY)  || 'null'),
      permissions:  JSON.parse(localStorage.getItem(PERMS_KEY) || 'null'),
    }
  } catch {
    return { accessToken: null, refreshToken: null, user: null, permissions: null }
  }
}

const initialState = {
  ...loadFromStorage(),
  isLoading: false,
  error: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { access, refresh, user } = action.payload
      state.accessToken  = access
      state.refreshToken = refresh
      state.user         = user
      state.permissions  = user?.permissions || null
      state.error        = null
      localStorage.setItem(TOKEN_KEY,   access)
      localStorage.setItem(REFRESH_KEY, refresh)
      localStorage.setItem(USER_KEY,    JSON.stringify(user))
      // Persist permissions separately for fast access
      if (user?.permissions) {
        localStorage.setItem(PERMS_KEY, JSON.stringify(user.permissions))
      }
    },
    setPermissions: (state, action) => {
      state.permissions = action.payload
      localStorage.setItem(PERMS_KEY, JSON.stringify(action.payload))
    },
    logout: (state) => {
      state.accessToken  = null
      state.refreshToken = null
      state.user         = null
      state.permissions  = null
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(REFRESH_KEY)
      localStorage.removeItem(USER_KEY)
      localStorage.removeItem(PERMS_KEY)
    },
    setLoading: (state, action) => { state.isLoading = action.payload },
    setError:   (state, action) => { state.error = action.payload },
    updateProfile: (state, action) => {
      state.user = { ...state.user, ...action.payload }
      localStorage.setItem(USER_KEY, JSON.stringify(state.user))
    },
  },
})

export const { setCredentials, setPermissions, logout, setLoading, setError, updateProfile } = authSlice.actions

// Selectors
export const selectCurrentUser      = (state) => state.auth.user
export const selectAccessToken      = (state) => state.auth.accessToken
export const selectIsAuthenticated  = (state) => !!state.auth.accessToken
export const selectUserRole         = (state) => state.auth.user?.role
export const selectUserPermissions  = (state) => state.auth.permissions

export default authSlice.reducer
