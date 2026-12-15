import { baseApi } from '../../../services/baseApi'

export const inventoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getInventoryItems: builder.query({
      query: (params) => ({ url: '/inventory/items/', params }),
      providesTags: ['Inventory'],
    }),
    getInventoryItem: builder.query({
      query: (id) => `/inventory/items/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Inventory', id }],
    }),
    createInventoryItem: builder.mutation({
      query: (data) => ({ url: '/inventory/items/', method: 'POST', body: data }),
      invalidatesTags: ['Inventory'],
    }),
    updateInventoryItem: builder.mutation({
      query: ({ id, ...data }) => ({ url: `/inventory/items/${id}/`, method: 'PUT', body: data }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Inventory', id }],
    }),
    deleteInventoryItem: builder.mutation({
      query: (id) => ({ url: `/inventory/items/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Inventory'],
    }),
    adjustStock: builder.mutation({
      query: ({ id, movement_type, quantity, notes }) => ({
        url: `/inventory/items/${id}/adjust-stock/`,
        method: 'POST',
        body: { movement_type, quantity, notes }
      }),
      invalidatesTags: ['Inventory'],
    }),
    getItemCategories: builder.query({
      query: () => '/inventory/categories/',
      transformResponse: (res) => res?.results || res || [],
    }),
  }),
})

export const {
  useGetInventoryItemsQuery,
  useGetInventoryItemQuery,
  useCreateInventoryItemMutation,
  useUpdateInventoryItemMutation,
  useDeleteInventoryItemMutation,
  useAdjustStockMutation,
  useGetItemCategoriesQuery,
} = inventoryApi
