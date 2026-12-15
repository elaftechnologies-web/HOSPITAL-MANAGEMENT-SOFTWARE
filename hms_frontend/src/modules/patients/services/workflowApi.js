import { baseApi } from '../../../services/baseApi'

export const workflowApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // List all visits (with optional filters: status, date, doctor, search)
    getVisits: builder.query({
      query: (params = {}) => ({
        url: 'visits/',
        params,
      }),
      providesTags: ['PatientVisit'],
    }),

    // Get single visit detail
    getVisitById: builder.query({
      query: (id) => `visits/${id}/`,
      providesTags: (result, error, id) => [{ type: 'PatientVisit', id }],
    }),

    // STEP 1: Reception Check-in
    checkInPatient: builder.mutation({
      query: (data) => ({
        url: 'visits/check-in/',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['PatientVisit'],
    }),

    // STEP 2: Doctor Consultation Submit
    submitDoctorConsultation: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `visits/${id}/consult/`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['PatientVisit'],
    }),

    // STEP 1B: ER Emergency Triage
    triagePatient: builder.mutation({
      query: (data) => ({
        url: 'visits/triage/',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['PatientVisit'],
    }),

    // Check if visit is ready for print
    checkReadyVisit: builder.mutation({
      query: (id) => ({
        url: `visits/${id}/check-ready/`,
        method: 'POST',
      }),
      invalidatesTags: ['PatientVisit'],
    }),

    // STEP 6: Reception Print Slip
    printVisitSlip: builder.mutation({
      query: (id) => ({
        url: `visits/${id}/print/`,
        method: 'POST',
      }),
      invalidatesTags: ['PatientVisit'],
    }),
  }),
})

export const {
  useGetVisitsQuery,
  useGetVisitByIdQuery,
  useCheckInPatientMutation,
  useTriagePatientMutation,
  useSubmitDoctorConsultationMutation,
  useCheckReadyVisitMutation,
  usePrintVisitSlipMutation,
} = workflowApi
