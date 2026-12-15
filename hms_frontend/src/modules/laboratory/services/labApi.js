import { baseApi } from '../../../services/baseApi'

export const labApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLabRequests: builder.query({
      query: (params) => ({ url: '/lab/requests/', params }),
      providesTags: ['LabRequest'],
    }),
    getLabRequest: builder.query({
      query: (id) => `/lab/requests/${id}/`,
      providesTags: (result, error, id) => [{ type: 'LabRequest', id }],
    }),
    getLabTests: builder.query({
      query: () => '/lab/tests/',
    }),
    createLabRequest: builder.mutation({
      query: (data) => ({ url: '/lab/requests/', method: 'POST', body: data }),
      invalidatesTags: ['LabRequest'],
    }),
    updateLabStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/lab/requests/${id}/update_status/`,
        method: 'POST',
        body: { status }
      }),
      invalidatesTags: ['LabRequest', 'PatientVisit'],
    }),
    addLabResult: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/lab/requests/${id}/add_result/`,
        method: 'POST',
        body: data
      }),
      invalidatesTags: ['LabRequest', 'PatientVisit'],
    }),
    deleteLabRequest: builder.mutation({
      query: (id) => ({ url: `/lab/requests/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['LabRequest'],
    }),
  }),
})

export const {
  useGetLabRequestsQuery,
  useGetLabRequestQuery,
  useGetLabTestsQuery,
  useCreateLabRequestMutation,
  useUpdateLabStatusMutation,
  useAddLabResultMutation,
  useDeleteLabRequestMutation,
} = labApi
