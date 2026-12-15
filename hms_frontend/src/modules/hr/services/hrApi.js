import { baseApi } from '../../../services/baseApi'

export const hrApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPayrolls: builder.query({
      query: (params) => ({ url: '/hr/payroll/', params }),
      providesTags: ['Payroll'],
    }),
    createPayroll: builder.mutation({
      query: (data) => ({ url: '/hr/payroll/', method: 'POST', body: data }),
      invalidatesTags: ['Payroll'],
    }),
    markPayrollPaid: builder.mutation({
      query: ({ id, reference }) => ({
        url: `/hr/payroll/${id}/mark-paid/`,
        method: 'POST',
        body: { reference }
      }),
      invalidatesTags: ['Payroll'],
    }),
    deletePayroll: builder.mutation({
      query: (id) => ({ url: `/hr/payroll/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Payroll'],
    }),
    getAttendances: builder.query({
      query: (params) => ({ url: '/hr/attendance/', params }),
      transformResponse: (res) => res?.results || res || [],
      providesTags: ['Attendance'],
    }),
    markAttendance: builder.mutation({
      query: (data) => ({ url: '/hr/attendance/', method: 'POST', body: data }),
      invalidatesTags: ['Attendance'],
    }),
  }),
})

export const {
  useGetPayrollsQuery,
  useCreatePayrollMutation,
  useMarkPayrollPaidMutation,
  useDeletePayrollMutation,
  useGetAttendancesQuery,
  useMarkAttendanceMutation,
} = hrApi
