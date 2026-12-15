import { baseApi } from '../../../services/baseApi'

export const patientApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPatients: builder.query({
      query: (params) => ({ url: '/patients/', params }),
      providesTags: ['Patient'],
    }),
    getPatient: builder.query({
      query: (id) => `/patients/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Patient', id }],
    }),
    createPatient: builder.mutation({
      query: (data) => ({ url: '/patients/', method: 'POST', body: data }),
      invalidatesTags: ['Patient'],
    }),
    updatePatient: builder.mutation({
      query: ({ id, ...data }) => ({ url: `/patients/${id}/`, method: 'PUT', body: data }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Patient', id }],
    }),
    deletePatient: builder.mutation({
      query: (id) => ({ url: `/patients/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Patient'],
    }),
    searchPatients: builder.query({
      query: (q) => `/patients/search/?q=${q}`,
    }),
    getPatientHistory: builder.query({
      query: (id) => `/patients/${id}/history/`,
    }),
    getPatientVitals: builder.query({
      query: (id) => `/patients/${id}/vitals/`,
      transformResponse: (res) => res?.results || res || [],
      providesTags: (result, error, id) => [{ type: 'Patient', id: `${id}-vitals` }],
    }),
    addVitals: builder.mutation({
      query: ({ patientId, ...data }) => ({
        url: `/patients/${patientId}/vitals/`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { patientId }) => [{ type: 'Patient', id: `${patientId}-vitals` }],
    }),
    getPatientMedicalRecords: builder.query({
      query: (id) => `/patients/${id}/medical-records/`,
      transformResponse: (res) => res?.results || res || [],
      providesTags: (result, error, id) => [{ type: 'Patient', id: `${id}-records` }],
    }),
    addMedicalRecord: builder.mutation({
      query: ({ patientId, ...data }) => ({
        url: `/patients/${patientId}/medical-records/`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { patientId }) => [
        { type: 'Patient', id: patientId },
        { type: 'Patient', id: `${patientId}-records` }
      ],
    }),
    getPatientAllergies: builder.query({
      query: (id) => `/patients/${id}/allergies/`,
      transformResponse: (res) => res?.results || res || [],
      providesTags: (result, error, id) => [{ type: 'Patient', id: `${id}-allergies` }],
    }),
    addAllergy: builder.mutation({
      query: ({ patientId, ...data }) => ({
        url: `/patients/${patientId}/allergies/`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { patientId }) => [
        { type: 'Patient', id: patientId },
        { type: 'Patient', id: `${patientId}-allergies` }
      ],
    }),
  }),
})

export const {
  useGetPatientsQuery,
  useGetPatientQuery,
  useCreatePatientMutation,
  useUpdatePatientMutation,
  useDeletePatientMutation,
  useSearchPatientsQuery,
  useGetPatientHistoryQuery,
  useGetPatientVitalsQuery,
  useAddVitalsMutation,
  useGetPatientMedicalRecordsQuery,
  useAddMedicalRecordMutation,
  useGetPatientAllergiesQuery,
  useAddAllergyMutation,
} = patientApi
