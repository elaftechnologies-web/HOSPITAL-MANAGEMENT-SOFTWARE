import { baseApi } from '../../../services/baseApi'

export const pharmacyApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMedicines: builder.query({
      query: (params) => ({ url: '/pharmacy/medicines/', params }),
      providesTags: ['Medicine'],
    }),
    getMedicine: builder.query({
      query: (id) => `/pharmacy/medicines/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Medicine', id }],
    }),
    createMedicine: builder.mutation({
      query: (data) => ({ url: '/pharmacy/medicines/', method: 'POST', body: data }),
      invalidatesTags: ['Medicine'],
    }),
    updateMedicine: builder.mutation({
      query: ({ id, ...data }) => ({ url: `/pharmacy/medicines/${id}/`, method: 'PUT', body: data }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Medicine', id }],
    }),
    deleteMedicine: builder.mutation({
      query: (id) => ({ url: `/pharmacy/medicines/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Medicine'],
    }),
    dispenseMedicine: builder.mutation({
      query: ({ id, quantity, notes }) => ({
        url: `/pharmacy/medicines/${id}/dispense/`,
        method: 'POST',
        body: { quantity, notes }
      }),
      invalidatesTags: ['Medicine'],
    }),
    getCategories: builder.query({
      query: () => '/pharmacy/categories/',
      transformResponse: (res) => res?.results || res || [],
    }),
    posCheckout: builder.mutation({
      query: (data) => ({ url: '/pharmacy/pos/checkout/', method: 'POST', body: data }),
      invalidatesTags: ['Medicine', 'POS'],
    }),
    getPOSSalesHistory: builder.query({
      query: () => '/pharmacy/pos/sales_history/',
      transformResponse: (res) => res?.results || res || [],
      providesTags: ['POS'],
    }),
    addStockBatch: builder.mutation({
      query: (data) => ({ url: '/pharmacy/batches/', method: 'POST', body: data }),
      invalidatesTags: ['Medicine'],
    }),
    createStockAdjustment: builder.mutation({
      query: (data) => ({ url: '/pharmacy/adjustments/', method: 'POST', body: data }),
      invalidatesTags: ['Medicine'],
    }),
    getPharmacySummary: builder.query({
      query: () => '/pharmacy/reports/summary/',
      providesTags: ['POS', 'Medicine'],
    }),
    getBestsellers: builder.query({
      query: () => '/pharmacy/reports/bestsellers/',
      transformResponse: (res) => res?.results || res || [],
      providesTags: ['POS'],
    }),
    getExpiries: builder.query({
      query: (params) => ({ url: '/pharmacy/reports/expiries/', params }),
      transformResponse: (res) => res?.results || res || [],
      providesTags: ['Medicine'],
    }),
  }),
})

export const {
  useGetMedicinesQuery,
  useGetMedicineQuery,
  useCreateMedicineMutation,
  useUpdateMedicineMutation,
  useDeleteMedicineMutation,
  useDispenseMedicineMutation,
  useGetCategoriesQuery,
  usePosCheckoutMutation,
  useGetPOSSalesHistoryQuery,
  useAddStockBatchMutation,
  useCreateStockAdjustmentMutation,
  useGetPharmacySummaryQuery,
  useGetBestsellersQuery,
  useGetExpiriesQuery,
} = pharmacyApi
