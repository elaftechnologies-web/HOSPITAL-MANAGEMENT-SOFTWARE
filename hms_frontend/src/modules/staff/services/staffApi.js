import { baseApi } from '../../../services/baseApi'

export const staffApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStaff: builder.query({
      query: (params) => ({ url: '/staff/', params }),
      providesTags: ['Staff'],
    }),
    getDoctors: builder.query({
      query: () => '/staff/doctors/',
      transformResponse: (res) => res?.results || res || [],
      providesTags: ['Staff'],
    }),
    getStaffMember: builder.query({
      query: (id) => `/staff/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Staff', id }],
    }),
    createStaff: builder.mutation({
      query: (data) => ({ url: '/staff/', method: 'POST', body: data }),
      invalidatesTags: ['Staff'],
    }),
    updateStaff: builder.mutation({
      query: ({ id, ...data }) => ({ url: `/staff/${id}/`, method: 'PUT', body: data }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Staff', id }],
    }),
    deleteStaff: builder.mutation({
      query: (id) => ({ url: `/staff/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Staff'],
    }),
    getDepartments: builder.query({
      query: () => '/staff/departments/',
      transformResponse: (res) => res?.results || res || [],
    }),
    createDepartment: builder.mutation({
      query: (data) => ({ url: '/staff/departments/', method: 'POST', body: data }),
    }),
    getDutyRosters: builder.query({
      query: (params) => ({ url: '/staff/roster/', params }),
      transformResponse: (res) => res?.results || res || [],
      providesTags: ['DutyRoster'],
    }),
    createDutyRoster: builder.mutation({
      query: (data) => ({ url: '/staff/roster/', method: 'POST', body: data }),
      invalidatesTags: ['DutyRoster'],
    }),
  }),
})

export const {
  useGetStaffQuery,
  useGetDoctorsQuery,
  useGetStaffMemberQuery,
  useCreateStaffMutation,
  useUpdateStaffMutation,
  useDeleteStaffMutation,
  useGetDepartmentsQuery,
  useCreateDepartmentMutation,
  useGetDutyRostersQuery,
  useCreateDutyRosterMutation,
} = staffApi
