/**
 * Custom wrapper around fetch that automatically attaches JWT authorization
 * headers and handles silent token refreshes on 401 responses.
 */

const TOKEN_KEY = 'hms_access_token'
const REFRESH_KEY = 'hms_refresh_token'

export async function authFetch(url, options = {}) {
  const getAccessToken = () => localStorage.getItem(TOKEN_KEY) || localStorage.getItem('token') || ''
  const getRefreshToken = () => localStorage.getItem(REFRESH_KEY) || ''

  const isFormData = options.body instanceof FormData
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {})
  }
  if (isFormData) {
    delete headers['Content-Type']
  }

  const token = getAccessToken()
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let response = await fetch(url, { ...options, headers })

  // If 401 Unauthorized, attempt automatic token refresh
  if (response.status === 401) {
    const refreshToken = getRefreshToken()
    if (refreshToken) {
      try {
        const refreshRes = await fetch('/api/v1/auth/token/refresh/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh: refreshToken })
        })

        if (refreshRes.ok) {
          const refreshData = await refreshRes.json()
          if (refreshData.access) {
            localStorage.setItem(TOKEN_KEY, refreshData.access)
            if (refreshData.refresh) {
              localStorage.setItem(REFRESH_KEY, refreshData.refresh)
            }

            // Retry original request with new access token
            const retryHeaders = {
              ...headers,
              'Authorization': `Bearer ${refreshData.access}`
            }
            response = await fetch(url, { ...options, headers: retryHeaders })
          }
        }
      } catch (err) {
        console.error('Silent token refresh failed:', err)
      }
    }
  }

  return response
}

export default authFetch
