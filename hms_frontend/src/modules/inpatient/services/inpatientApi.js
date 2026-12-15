import { baseApi } from '../../../services/baseApi'

export const inpatientApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWards: builder.query({
      query: () => '/inpatient/wards/',
      transformResponse: (res) => res?.results || res || [],
      providesTags: ['Ward'],
    }),
    getBeds: builder.query({
      query: (params) => ({ url: '/inpatient/beds/', params }),
      transformResponse: (res) => res?.results || res || [],
      providesTags: ['Bed'],
    }),
    getAdmissions: builder.query({
      query: (params) => ({ url: '/inpatient/admissions/', params }),
      transformResponse: (res) => res?.results || res || [],
      providesTags: ['Admission'],
    }),
    admitPatient: builder.mutation({
      query: (data) => ({ url: '/inpatient/admissions/', method: 'POST', body: data }),
      invalidatesTags: ['Ward', 'Bed', 'Admission'],
    }),
    dischargePatient: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/inpatient/admissions/${id}/discharge/`,
        method: 'POST',
        body: data
      }),
      invalidatesTags: ['Ward', 'Bed', 'Admission'],
    }),
  }),
})

export const {
  useGetWardsQuery,
  useGetBedsQuery,
  useGetAdmissionsQuery,
  useAdmitPatientMutation,
  useDischargePatientMutation,
} = inpatientApi
