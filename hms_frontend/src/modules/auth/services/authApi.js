import { baseApi } from '../../../services/baseApi'
import { setCredentials, logout } from '../store/authSlice'

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials) => ({
        url: '/auth/login/',
        method: 'POST',
        body: credentials,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(setCredentials({
            access: data.access,
            refresh: data.refresh,
            user: data.user,
          }))
        } catch {
          // Login failed — error is handled by the component via .unwrap()
        }
      },
    }),
    logout: builder.mutation({
      query: (refreshToken) => ({
        url: '/auth/logout/',
        method: 'POST',
        body: { refresh_token: refreshToken },
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await queryFulfilled
        dispatch(logout())
        dispatch(baseApi.util.resetApiState())
      },
    }),
    refreshToken: builder.mutation({
      query: (refreshToken) => ({
        url: '/auth/token/refresh/',
        method: 'POST',
        body: { refresh: refreshToken },
      }),
    }),
    getMe: builder.query({
      query: () => '/auth/me/',
      providesTags: ['User'],
    }),
    updateMe: builder.mutation({
      query: (data) => ({
        url: '/auth/me/',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['User'],
    }),
    changePassword: builder.mutation({
      query: (data) => ({
        url: '/auth/password/change/',
        method: 'POST',
        body: data,
      }),
    }),
    getUsers: builder.query({
      query: (params) => ({ url: '/auth/users/', params }),
    }),
    createUser: builder.mutation({
      query: (data) => ({
        url: '/auth/users/create/',
        method: 'POST',
        body: data,
      }),
    }),
    getRoles: builder.query({
      query: () => '/auth/roles/',
    }),
  }),
})

export const {
  useLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
  useUpdateMeMutation,
  useChangePasswordMutation,
  useGetUsersQuery,
  useCreateUserMutation,
  useGetRolesQuery,
} = authApi
