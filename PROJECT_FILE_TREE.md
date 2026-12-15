# 📁 HMS System — Project File Directory Index

This document provides a clean directory tree and index of all core source files, configurations, and modules across the project.

---

## 🟢 Root Configuration & Scripts
- `docker-compose.yml` — Main Docker Compose orchestration file (10 services)
- `.env` — Environment configuration file
- `.env.example` — Environment template configuration
- `README.md` — Project setup documentation and run guide
- `PROJECT_FILE_TREE.md` — Complete directory and file index

---

## 🔷 Frontend (`hms_frontend`)

### Base Configuration & HTML
- `hms_frontend/Dockerfile` — Frontend Docker image build instructions
- `hms_frontend/package.json` — React 18, Vite, Redux Toolkit, Tailwind/CSS dependencies
- `hms_frontend/vite.config.js` — Vite build and proxy settings
- `hms_frontend/index.html` — Main HTML entry template
- `hms_frontend/src/main.jsx` — React root application renderer
- `hms_frontend/src/App.jsx` — Top-level App wrapper
- `hms_frontend/src/index.css` — Global CSS Design System tokens & utilities

### Shared Infrastructure & Layouts
- `hms_frontend/src/routes/index.jsx` — React Router v6 complete route definitions
- `hms_frontend/src/services/baseApi.js` — RTK Query base API with auto JWT handling
- `hms_frontend/src/services/websocketService.js` — Live WebSocket connection service
- `hms_frontend/src/store/index.js` — Redux Store configuration
- `hms_frontend/src/shared/components/guards/RouteGuards.jsx` — Private, Public, & RoleGuard components
- `hms_frontend/src/shared/components/layout/DashboardLayout.jsx` — Standard dashboard wrapper layout
- `hms_frontend/src/shared/components/layout/Sidebar.jsx` — Role-based sidebar navigation

### Frontend Modules & Pages
- **Analytics & Admin**:
  - `hms_frontend/src/modules/analytics/pages/AdminDashboard.jsx`
  - `hms_frontend/src/modules/analytics/services/analyticsApi.js`
- **Appointments & OPD**:
  - `hms_frontend/src/modules/appointments/pages/AppointmentListPage.jsx`
  - `hms_frontend/src/modules/appointments/pages/OPDQueuePage.jsx`
  - `hms_frontend/src/modules/appointments/pages/ReceptionDashboard.jsx`
  - `hms_frontend/src/modules/appointments/services/appointmentApi.js`
- **Authentication**:
  - `hms_frontend/src/modules/auth/pages/LoginPage.jsx`
  - `hms_frontend/src/modules/auth/services/authApi.js`
  - `hms_frontend/src/modules/auth/store/authSlice.js`
- **Billing & Finance**:
  - `hms_frontend/src/modules/billing/pages/BillingDashboard.jsx`
  - `hms_frontend/src/modules/billing/services/billingApi.js`
- **HR & Payroll**:
  - `hms_frontend/src/modules/hr/pages/HRDashboard.jsx`
  - `hms_frontend/src/modules/hr/services/hrApi.js`
- **Inpatient & Wards**:
  - `hms_frontend/src/modules/inpatient/pages/WardDashboard.jsx`
  - `hms_frontend/src/modules/inpatient/services/inpatientApi.js`
- **Inventory**:
  - `hms_frontend/src/modules/inventory/pages/InventoryDashboard.jsx`
  - `hms_frontend/src/modules/inventory/services/inventoryApi.js`
- **Laboratory**:
  - `hms_frontend/src/modules/laboratory/pages/LabDashboard.jsx`
  - `hms_frontend/src/modules/laboratory/services/labApi.js`
- **Patients**:
  - `hms_frontend/src/modules/patients/pages/PatientDetailPage.jsx`
  - `hms_frontend/src/modules/patients/pages/PatientListPage.jsx`
  - `hms_frontend/src/modules/patients/pages/PatientRegisterPage.jsx`
  - `hms_frontend/src/modules/patients/services/patientApi.js`
- **Pharmacy**:
  - `hms_frontend/src/modules/pharmacy/pages/PharmacyDashboard.jsx`
  - `hms_frontend/src/modules/pharmacy/services/pharmacyApi.js`
- **Settings**:
  - `hms_frontend/src/modules/settings/pages/SettingsPage.jsx`
- **Staff**:
  - `hms_frontend/src/modules/staff/pages/DoctorDashboard.jsx`
  - `hms_frontend/src/modules/staff/pages/StaffListPage.jsx`
  - `hms_frontend/src/modules/staff/pages/StaffRegisterPage.jsx`
  - `hms_frontend/src/modules/staff/services/staffApi.js`

---

## 🐍 Backend (`hms_backend`)

### Core & Server Configuration
- `hms_backend/Dockerfile` — Backend Python 3.12 Dockerfile
- `hms_backend/manage.py` — Django management runner
- `hms_backend/requirements/development.txt` — Python dependencies (Django 5, DRF, Celery, Channels)
- `hms_backend/requirements/production.txt` — Production dependencies
- `hms_backend/config/urls.py` — Django URL dispatcher
- `hms_backend/config/asgi.py` — ASGI application entry for WebSocket & HTTP
- `hms_backend/config/settings/base.py` — Base Django settings
- `hms_backend/config/settings/development.py` — Development settings
- `hms_backend/config/settings/production.py` — Production settings
- `hms_backend/celery_config/celery.py` — Celery asynchronous task runner config
- `hms_backend/channels_config/middleware.py` — Channels WebSocket JWT auth middleware

### Django Apps (`hms_backend/apps/`)
- **`analytics`**: `models.py`, `urls.py`, `views.py`, `serializers.py`
- **`appointments`**: `models.py`, `urls.py`, `opd_urls.py`, `views.py`, `serializers.py`
- **`authentication`**:
  - `models.py` — Custom User, Role, UserRole, AuditLog models
  - `serializers.py` — User, JWT Token, Role serializers
  - `urls.py` — Auth endpoints (`/login/`, `/me/`, `/users/`, `/roles/`)
  - `views.py` — Auth API views
  - `permissions.py` — Role-based permission classes
  - `management/commands/create_default_roles.py` — Default roles generator
  - `management/commands/seed_dummy_accounts.py` — Seeder for all 10 role dummy accounts
- **`billing`**: `models.py`, `urls.py`, `views.py`, `serializers.py`
- **`core`**: `models.py`, `middleware.py`, `exceptions.py`, `pagination.py`, `management/commands/wait_for_db.py`
- **`hr`**: `models.py`, `urls.py`, `views.py`, `serializers.py`
- **`inpatient`**: `models.py`, `urls.py`, `admission_urls.py`, `views.py`, `serializers.py`
- **`inventory`**: `models.py`, `urls.py`, `views.py`, `serializers.py`
- **`laboratory`**: `models.py`, `urls.py`, `views.py`, `serializers.py`
- **`patients`**: `models.py`, `urls.py`, `views.py`, `serializers.py`
- **`pharmacy`**: `models.py`, `urls.py`, `views.py`, `serializers.py`
- **`staff`**: `models.py`, `urls.py`, `dept_urls.py`, `views.py`, `serializers.py`

---

## ⚡ FastAPI Services (`fastapi_services/`)
- `fastapi_services/notifications/Dockerfile` — FastAPI service Dockerfile
- `fastapi_services/notifications/main.py` — FastAPI real-time notifications server
- `fastapi_services/notifications/requirements.txt` — FastAPI dependencies

---

## 🌐 Nginx Gateway & Scripts
- `nginx/Dockerfile` — Nginx reverse proxy Dockerfile
- `nginx/nginx.conf` — Nginx API gateway routing configuration
- `scripts/init_db.sql` — PostgreSQL database initial SQL schema
