import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectIsAuthenticated, selectUserRole } from '../modules/auth/store/authSlice'
import { PrivateRoute, PublicRoute, RoleGuard } from '../shared/components/guards/RouteGuards'

// Pages
import LoginPage from '../modules/auth/pages/LoginPage'
import AdminDashboard from '../modules/analytics/pages/AdminDashboard'
import PatientListPage from '../modules/patients/pages/PatientListPage'
import PatientRegisterPage from '../modules/patients/pages/PatientRegisterPage'
import PatientDetailPage from '../modules/patients/pages/PatientDetailPage'
import AppointmentListPage from '../modules/appointments/pages/AppointmentListPage'
import OPDQueuePage from '../modules/appointments/pages/OPDQueuePage'
import StaffListPage from '../modules/staff/pages/StaffListPage'
import StaffRegisterPage from '../modules/staff/pages/StaffRegisterPage'
import PharmacyDashboard from '../modules/pharmacy/pages/PharmacyDashboard'
import LabDashboard from '../modules/laboratory/pages/LabDashboard'
import BillingDashboard from '../modules/billing/pages/BillingDashboard'
import WardDashboard from '../modules/inpatient/pages/WardDashboard'
import InventoryDashboard from '../modules/inventory/pages/InventoryDashboard'
import HRDashboard from '../modules/hr/pages/HRDashboard'
import DoctorDashboard from '../modules/staff/pages/DoctorDashboard'
import ReceptionDashboard from '../modules/appointments/pages/ReceptionDashboard'
import SettingsPage from '../modules/settings/pages/SettingsPage'
import ReportBuilderPage from '../modules/settings/pages/ReportBuilderPage'
import EMRPage from '../modules/staff/pages/EMRPage'
import PrescriptionsPage from '../modules/staff/pages/PrescriptionsPage'
import DoctorSchedulePage from '../modules/staff/pages/DoctorSchedulePage'
import StaffAttendanceDashboard from '../modules/staff/pages/StaffAttendanceDashboard'
import RolePermissionsPage from '../modules/auth/pages/RolePermissionsPage'
import UserManagementPage from '../modules/auth/pages/UserManagementPage'
import NotificationsPage from '../modules/notifications/pages/NotificationsPage'
import OPDTokenReprintPage from '../modules/appointments/pages/OPDTokenReprintPage'

// Newly Added Module Dashboards
import EmergencyDashboard from '../modules/emergency/pages/EmergencyDashboard'
import OTDashboard from '../modules/ot/pages/OTDashboard'
import RadiologyDashboard from '../modules/radiology/pages/RadiologyDashboard'
import BloodBankDashboard from '../modules/blood_bank/pages/BloodBankDashboard'
import InsuranceDashboard from '../modules/insurance/pages/InsuranceDashboard'
import MaternityDashboard from '../modules/maternity/pages/MaternityDashboard'
import AmbulanceDashboard from '../modules/ambulance/pages/AmbulanceDashboard'
import FeedbackDashboard from '../modules/feedback/pages/FeedbackDashboard'
import VendorDashboard from '../modules/procurement/pages/VendorDashboard'
import EquipmentDashboard from '../modules/equipment/pages/EquipmentDashboard'
import CSSDDashboard from '../modules/cssd/pages/CSSDDashboard'
import ReferralDashboard from '../modules/referrals/pages/ReferralDashboard'

// Analytics & Reports Sub-pages
import ReportsOverviewPage from '../modules/analytics/pages/ReportsOverviewPage'
import PatientReportPage from '../modules/analytics/pages/reports/PatientReportPage'
import RevenueReportPage from '../modules/analytics/pages/reports/RevenueReportPage'
import BedOccupancyReportPage from '../modules/analytics/pages/reports/BedOccupancyReportPage'
import LabReportPage from '../modules/analytics/pages/reports/LabReportPage'
import RadiologyReportPage from '../modules/analytics/pages/reports/RadiologyReportPage'
import BloodBankReportPage from '../modules/analytics/pages/reports/BloodBankReportPage'
import PharmacyReportPage from '../modules/analytics/pages/reports/PharmacyReportPage'
import DoctorLoadReportPage from '../modules/analytics/pages/reports/DoctorLoadReportPage'
import OTSurgReportPage from '../modules/analytics/pages/reports/OTSurgReportPage'
import StaffAttendanceReportPage from '../modules/analytics/pages/reports/StaffAttendanceReportPage'

function RootRedirect() {
  const reduxAuth = useSelector(selectIsAuthenticated)
  const hasLocalToken = !!localStorage.getItem('hms_access_token')
  const isAuthenticated = reduxAuth || hasLocalToken
  const role = useSelector(selectUserRole)

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  switch (role) {
    case 'DOCTOR':
      return <Navigate to="/doctor/dashboard" replace />
    case 'RECEPTIONIST':
      return <Navigate to="/reception/dashboard" replace />
    case 'PHARMACIST':
      return <Navigate to="/pharmacy/dashboard" replace />
    case 'LAB_TECHNICIAN':
      return <Navigate to="/lab/dashboard" replace />
    case 'PATIENT':
      return <Navigate to="/patient/dashboard" replace />
    default:
      return <Navigate to="/admin/dashboard" replace />
  }
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />

      {/* Admin Portal */}
      <Route path="/admin/*" element={
        <PrivateRoute>
          <RoleGuard allowedRoles={['SUPER_ADMIN', 'ADMIN', 'HR_OFFICER', 'ACCOUNTANT']}>
            <Routes>
              <Route index element={<AdminDashboard />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="patients" element={<PatientListPage />} />
              <Route path="patients/register" element={<PatientRegisterPage />} />
              <Route path="patients/:id" element={<PatientDetailPage />} />
              <Route path="appointments" element={<AppointmentListPage />} />
              <Route path="opd" element={<OPDQueuePage />} />
              <Route path="staff" element={<StaffListPage />} />
              <Route path="staff/register" element={<StaffRegisterPage />} />
              <Route path="pharmacy" element={<PharmacyDashboard />} />
              <Route path="lab" element={<LabDashboard />} />
              <Route path="billing" element={<BillingDashboard />} />
              <Route path="inpatient" element={<WardDashboard />} />
              <Route path="inventory" element={<InventoryDashboard />} />
              <Route path="hr" element={<HRDashboard />} />
              <Route path="analytics" element={<ReportsOverviewPage />} />
              <Route path="reports/patients" element={<PatientReportPage />} />
              <Route path="reports/revenue" element={<RevenueReportPage />} />
              <Route path="reports/bed-occupancy" element={<BedOccupancyReportPage />} />
              <Route path="reports/lab" element={<LabReportPage />} />
              <Route path="reports/radiology" element={<RadiologyReportPage />} />
              <Route path="reports/blood-bank" element={<BloodBankReportPage />} />
              <Route path="reports/pharmacy" element={<PharmacyReportPage />} />
              <Route path="reports/doctors" element={<DoctorLoadReportPage />} />
              <Route path="reports/ot" element={<OTSurgReportPage />} />
              <Route path="reports/staff-attendance" element={<StaffAttendanceReportPage />} />
              <Route path="emr" element={<EMRPage />} />
              <Route path="prescriptions" element={<PrescriptionsPage />} />
              <Route path="schedule" element={<DoctorSchedulePage />} />
              <Route path="attendance" element={<StaffAttendanceDashboard />} />
              <Route path="roles" element={<RolePermissionsPage />} />
              <Route path="users" element={<UserManagementPage />} />
              <Route path="user-management" element={<UserManagementPage />} />
              <Route path="report-builder" element={<ReportBuilderPage />} />
              <Route path="opd-reprint" element={<OPDTokenReprintPage />} />
              <Route path="emergency" element={<EmergencyDashboard />} />
              <Route path="ot" element={<OTDashboard />} />
              <Route path="radiology" element={<RadiologyDashboard />} />
              <Route path="blood-bank" element={<BloodBankDashboard />} />
              <Route path="insurance" element={<InsuranceDashboard />} />
              <Route path="maternity" element={<MaternityDashboard />} />
              <Route path="ambulance" element={<AmbulanceDashboard />} />
              <Route path="feedback" element={<FeedbackDashboard />} />
              <Route path="vendors" element={<VendorDashboard />} />
              <Route path="equipment" element={<EquipmentDashboard />} />
              <Route path="cssd" element={<CSSDDashboard />} />
              <Route path="referrals" element={<ReferralDashboard />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
            </Routes>
          </RoleGuard>
        </PrivateRoute>
      } />

      {/* Doctor Portal */}
      <Route path="/doctor/*" element={
        <PrivateRoute>
          <RoleGuard allowedRoles={['DOCTOR', 'NURSE']}>
            <Routes>
              <Route index element={<DoctorDashboard />} />
              <Route path="dashboard" element={<DoctorDashboard />} />
              <Route path="patients" element={<PatientListPage />} />
              <Route path="patients/register" element={<PatientRegisterPage />} />
              <Route path="patients/:id" element={<PatientDetailPage />} />
              <Route path="appointments" element={<AppointmentListPage />} />
              <Route path="opd" element={<OPDQueuePage />} />
              <Route path="emr" element={<EMRPage />} />
              <Route path="prescriptions" element={<PrescriptionsPage />} />
              <Route path="lab" element={<LabDashboard />} />
              <Route path="pharmacy" element={<PharmacyDashboard />} />
              <Route path="emergency" element={<EmergencyDashboard />} />
              <Route path="ot" element={<OTDashboard />} />
              <Route path="radiology" element={<RadiologyDashboard />} />
              <Route path="blood-bank" element={<BloodBankDashboard />} />
              <Route path="maternity" element={<MaternityDashboard />} />
              <Route path="ambulance" element={<AmbulanceDashboard />} />
              <Route path="referrals" element={<ReferralDashboard />} />
              <Route path="schedule" element={<DoctorSchedulePage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/doctor/dashboard" replace />} />
            </Routes>
          </RoleGuard>
        </PrivateRoute>
      } />

      {/* Reception Portal */}
      <Route path="/reception/*" element={
        <PrivateRoute>
          <RoleGuard allowedRoles={['RECEPTIONIST']}>
            <Routes>
              <Route index element={<ReceptionDashboard />} />
              <Route path="dashboard" element={<ReceptionDashboard />} />
              <Route path="patients" element={<PatientListPage />} />
              <Route path="patients/register" element={<PatientRegisterPage />} />
              <Route path="patients/:id" element={<PatientDetailPage />} />
              <Route path="appointments" element={<AppointmentListPage />} />
              <Route path="opd" element={<OPDQueuePage />} />
              <Route path="opd-reprint" element={<OPDTokenReprintPage />} />
              <Route path="billing" element={<BillingDashboard />} />
              <Route path="staff" element={<StaffListPage />} />
              <Route path="emergency" element={<EmergencyDashboard />} />
              <Route path="ambulance" element={<AmbulanceDashboard />} />
              <Route path="insurance" element={<InsuranceDashboard />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/reception/dashboard" replace />} />
            </Routes>
          </RoleGuard>
        </PrivateRoute>
      } />

      {/* Pharmacy Portal */}
      <Route path="/pharmacy/*" element={
        <PrivateRoute>
          <RoleGuard allowedRoles={['PHARMACIST']}>
            <Routes>
              <Route index element={<PharmacyDashboard />} />
              <Route path="dashboard" element={<PharmacyDashboard />} />
              <Route path="prescriptions" element={<PrescriptionsPage />} />
              <Route path="drugs" element={<PharmacyDashboard />} />
              <Route path="batches" element={<PharmacyDashboard />} />
              <Route path="alerts" element={<PharmacyDashboard />} />
              <Route path="inventory" element={<InventoryDashboard />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/pharmacy/dashboard" replace />} />
            </Routes>
          </RoleGuard>
        </PrivateRoute>
      } />

      {/* Lab Portal */}
      <Route path="/lab/*" element={
        <PrivateRoute>
          <RoleGuard allowedRoles={['LAB_TECHNICIAN']}>
            <Routes>
              <Route index element={<LabDashboard />} />
              <Route path="dashboard" element={<LabDashboard />} />
              <Route path="requests" element={<LabDashboard />} />
              <Route path="samples" element={<LabDashboard />} />
              <Route path="reports" element={<LabDashboard />} />
              <Route path="catalogue" element={<LabDashboard />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/lab/dashboard" replace />} />
            </Routes>
          </RoleGuard>
        </PrivateRoute>
      } />

      {/* Patient Portal */}
      <Route path="/patient/*" element={
        <PrivateRoute>
          <RoleGuard allowedRoles={['PATIENT']}>
            <Routes>
              <Route index element={<PatientListPage />} />
              <Route path="dashboard" element={<PatientListPage />} />
              <Route path="records" element={<EMRPage />} />
              <Route path="appointments" element={<AppointmentListPage />} />
              <Route path="lab-reports" element={<LabDashboard />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/patient/dashboard" replace />} />
            </Routes>
          </RoleGuard>
        </PrivateRoute>
      } />

      {/* Dedicated Reports Direct Routes */}
      <Route path="/reports/*" element={
        <PrivateRoute>
          <Routes>
            <Route index element={<ReportsOverviewPage />} />
            <Route path="patients" element={<PatientReportPage />} />
            <Route path="revenue" element={<RevenueReportPage />} />
            <Route path="bed-occupancy" element={<BedOccupancyReportPage />} />
            <Route path="lab" element={<LabReportPage />} />
            <Route path="radiology" element={<RadiologyReportPage />} />
            <Route path="blood-bank" element={<BloodBankReportPage />} />
            <Route path="pharmacy" element={<PharmacyReportPage />} />
            <Route path="doctors" element={<DoctorLoadReportPage />} />
            <Route path="ot" element={<OTSurgReportPage />} />
            <Route path="staff-attendance" element={<StaffAttendanceReportPage />} />
            <Route path="*" element={<Navigate to="/reports" replace />} />
          </Routes>
        </PrivateRoute>
      } />

      {/* Root Notifications */}
      <Route path="/notifications" element={<PrivateRoute><NotificationsPage /></PrivateRoute>} />

      {/* Default redirects */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  )
}
