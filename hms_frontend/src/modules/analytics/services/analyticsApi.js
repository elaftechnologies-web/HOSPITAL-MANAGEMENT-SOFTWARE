import { baseApi } from '../../../services/baseApi'

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardSummary: builder.query({
      query: (params) => ({
        url: '/analytics/dashboard-summary/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getReportsOverview: builder.query({
      query: () => '/analytics/reports/overview/',
      providesTags: ['Analytics'],
    }),
    getPatientReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/patients/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getRevenueReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/revenue/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getBedOccupancyReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/bed-occupancy/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getLabReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/lab/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getRadiologyReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/radiology/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getBloodBankReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/blood-bank/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getPharmacyReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/pharmacy/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getDoctorLoadReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/doctors/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getOTReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/ot/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
    getStaffAttendanceReport: builder.query({
      query: (params) => ({
        url: '/analytics/reports/staff-attendance/',
        params,
      }),
      providesTags: ['Analytics'],
    }),
  }),
})

export const {
  useGetDashboardSummaryQuery,
  useGetReportsOverviewQuery,
  useGetPatientReportQuery,
  useGetRevenueReportQuery,
  useGetBedOccupancyReportQuery,
  useGetLabReportQuery,
  useGetRadiologyReportQuery,
  useGetBloodBankReportQuery,
  useGetPharmacyReportQuery,
  useGetDoctorLoadReportQuery,
  useGetOTReportQuery,
  useGetStaffAttendanceReportQuery,
} = analyticsApi
