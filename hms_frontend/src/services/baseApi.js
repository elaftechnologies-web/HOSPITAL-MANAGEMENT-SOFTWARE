import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { setCredentials, logout } from '../modules/auth/store/authSlice'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'

const rawBaseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth?.accessToken || localStorage.getItem('hms_access_token')
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
    headers.set('Content-Type', 'application/json')
    return headers
  },
})

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions)

  const requestUrl = typeof args === 'string' ? args : args?.url || ''
  const isAuthEndpoint = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/token/refresh')

  if (result.error && result.error.status === 401 && !isAuthEndpoint) {
    const refreshToken = api.getState().auth?.refreshToken || localStorage.getItem('hms_refresh_token')
    if (refreshToken) {
      // Try to refresh token
      const refreshResult = await rawBaseQuery(
        {
          url: '/auth/token/refresh/',
          method: 'POST',
          body: { refresh: refreshToken },
        },
        api,
        extraOptions
      )

      if (refreshResult.data) {
        // Store the new tokens
        const currentUser = api.getState().auth?.user
        api.dispatch(
          setCredentials({
            access: refreshResult.data.access,
            refresh: refreshResult.data.refresh || refreshToken,
            user: currentUser,
          })
        )
        // Retry the original query with new access token
        result = await rawBaseQuery(args, api, extraOptions)
      } else if (refreshResult.error && refreshResult.error.status === 401) {
        // Refresh token itself is invalid/expired -> logout
        api.dispatch(logout())
      }
    }
  }

  return result
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Patient', 'Appointment', 'Staff', 'Drug', 'Prescription',
    'LabTest', 'TestRequest', 'Invoice', 'Payment', 'Ward', 'Bed',
    'Admission', 'Item', 'Stock', 'PurchaseOrder', 'Payroll',
    'Attendance', 'LeaveRequest', 'Analytics', 'PatientVisit',
  ],
  endpoints: () => ({}),
})
