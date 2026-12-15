import { baseApi } from '../../../services/baseApi'

export const appointmentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAppointments: builder.query({
      query: (params) => ({ url: '/appointments/', params }),
      providesTags: ['Appointment'],
    }),
    getAppointment: builder.query({
      query: (id) => `/appointments/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Appointment', id }],
    }),
    getTodayQueue: builder.query({
      query: (params) => ({ url: '/appointments/today_queue/', params }),
      providesTags: ['OPDQueue'],
    }),
    createAppointment: builder.mutation({
      query: (data) => ({ url: '/appointments/', method: 'POST', body: data }),
      invalidatesTags: ['Appointment', 'OPDQueue'],
    }),
    updateAppointment: builder.mutation({
      query: ({ id, ...data }) => ({ url: `/appointments/${id}/`, method: 'PUT', body: data }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Appointment', id }, 'OPDQueue'],
    }),
    callNextToken: builder.mutation({
      query: (id) => ({ url: `/appointments/${id}/call_next/`, method: 'POST' }),
      invalidatesTags: ['Appointment', 'OPDQueue'],
    }),
    completeAppointment: builder.mutation({
      query: (id) => ({ url: `/appointments/${id}/complete/`, method: 'POST' }),
      invalidatesTags: ['Appointment', 'OPDQueue'],
    }),
    cancelAppointment: builder.mutation({
      query: ({ id, cancellation_reason }) => ({
        url: `/appointments/${id}/cancel/`,
        method: 'POST',
        body: { cancellation_reason }
      }),
      invalidatesTags: ['Appointment', 'OPDQueue'],
    }),
    // OPD Token + Fee Receipt — print/reprint
    getTokenReceiptPdfUrl: builder.query({
      // Returns a URL string, not actual bytes — caller opens in new tab
      queryFn: () => ({ data: null }), // unused
    }),
    searchReceipts: builder.query({
      query: (params) => ({ url: '/appointments/receipts/', params }),
      providesTags: ['OPDReceipt'],
    }),
  }),
})

export const {
  useGetAppointmentsQuery,
  useGetAppointmentQuery,
  useGetTodayQueueQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useCallNextTokenMutation,
  useCompleteAppointmentMutation,
  useCancelAppointmentMutation,
  useSearchReceiptsQuery,
} = appointmentApi

/**
 * Open the OPD Token + Fee Receipt PDF in a new browser tab.
 * The browser's built-in PDF viewer will show a Print button.
 * @param {number|string} appointmentId
 * @param {string} token  — JWT access token
 */
export function openTokenReceiptPdf(appointmentId, token) {
  const base = import.meta.env.VITE_API_URL || '/api/v1'
  const url = `${base}/appointments/${appointmentId}/token-receipt-pdf/?_t=${Date.now()}`
  // Fetch with auth header, convert to blob URL, open
  fetch(url, { headers: { Authorization: `Bearer ${token}` } })
    .then(res => {
      if (!res.ok) throw new Error('PDF generation failed')
      return res.blob()
    })
    .then(blob => {
      const blobUrl = URL.createObjectURL(blob)
      const win = window.open(blobUrl, '_blank')
      if (win) {
        win.addEventListener('load', () => {
          setTimeout(() => win.print(), 500)
        })
      }
    })
    .catch(err => console.error('Token receipt PDF error:', err))
}
