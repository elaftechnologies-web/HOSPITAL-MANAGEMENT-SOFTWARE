import { baseApi } from '../../../services/baseApi'

export const billingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getInvoices: builder.query({
      query: (params) => ({ url: '/billing/invoices/', params }),
      providesTags: ['Invoice'],
    }),
    getInvoice: builder.query({
      query: (id) => `/billing/invoices/${id}/`,
      providesTags: (result, error, id) => [{ type: 'Invoice', id }],
    }),
    createInvoice: builder.mutation({
      query: (data) => ({ url: '/billing/invoices/', method: 'POST', body: data }),
      invalidatesTags: ['Invoice'],
    }),
    recordPayment: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/billing/invoices/${id}/record_payment/`,
        method: 'POST',
        body: data
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Invoice', id }, 'Invoice'],
    }),
    deleteInvoice: builder.mutation({
      query: (id) => ({ url: `/billing/invoices/${id}/`, method: 'DELETE' }),
      invalidatesTags: ['Invoice'],
    }),
    getServiceCharges: builder.query({
      query: () => '/billing/service-charges/',
    }),
  }),
})

export const {
  useGetInvoicesQuery,
  useGetInvoiceQuery,
  useCreateInvoiceMutation,
  useRecordPaymentMutation,
  useDeleteInvoiceMutation,
  useGetServiceChargesQuery,
} = billingApi
