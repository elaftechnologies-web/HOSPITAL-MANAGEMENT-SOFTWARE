# 🏥 HMS System
## 📚 Master Technical Architecture & System Documentation

---

> [!IMPORTANT]
> **HMS System** is a multi-department hospital management platform designed and architected by **Muhammad Danish**. The platform is powered by **Django 5 REST Framework**, **FastAPI**, **React 18 (Vite)**, **PostgreSQL 16**, **Redis 7**, **Celery**, **Django Channels WebSockets**, and **Docker Compose**.

---

## 📑 Table of Contents

1. [Architectural Overview & Engineering Vision](#1-architectural-overview--engineering-vision)
2. [Lead Architect & Developer Credits](#2-lead-architect--developer-credits)
3. [Technology Stack & System Components](#3-technology-stack--system-components)
4. [Containerization & Service Topology Diagram](#4-containerization--service-topology-diagram)
5. [Role-Based Access Control (RBAC) Security Architecture](#5-role-based-access-control-rbac-security-architecture)
6. [Backend Domain Microservices & App Structure](#6-backend-domain-microservices--app-structure)
7. [Real-time WebSockets & Asynchronous Job Queues](#7-real-time-websockets--asynchronous-job-queues)
8. [FastAPI Notification Microservice](#8-fastapi-notification-microservice)
9. [Frontend Modular Architecture (React 18 + RTK Query)](#9-frontend-modular-architecture-react-18--rtk-query)
10. [Database Relational Schema & ER Diagram](#10-database-relational-schema--er-diagram)
11. [Master API Directory & WebSockets Specification](#11-master-api-directory--websockets-specification)
12. [Local Setup, Docker Deployment & Vercel Guide](#12-local-setup-docker-deployment--vercel-guide)
13. [Troubleshooting & Diagnostics Guide](#13-troubleshooting--diagnostics-guide)

---

## 1. Architectural Overview & Engineering Vision

HMS System is designed to address the performance, security, and real-time concurrency needs of hospital operations. Built by **Muhammad Danish**, the architecture combines Python services with a modern React frontend.

Key engineering goals achieved in this architecture:
- **Zero-Downtime Real-Time OPD Queue**: Asynchronous WebSocket channels update nurse and doctor desks instantly when token numbers change.
- **Granular 10-Role RBAC**: Scoped JWT authentication guarantees strict clinical data privacy across doctors, nurses, receptionists, pharmacists, lab technicians, finance, HR, and patients.
- **Asynchronous Task Offloading**: Heavy tasks such as PDF medical report compilation, automated SMS dispatches, and periodic bed occupancy audits are delegated to Celery workers backed by Redis.
- **High-Throughput Notification Service**: Dedicated FastAPI microservice handles SMS (Twilio) and Email (SendGrid) requests asynchronously without slowing core Django HTTP endpoints.

---

## 2. Lead Architect & Developer Credits

```
================================================================================
                    HMS SYSTEM - ARCHITECTURE CREDITS
================================================================================
  Lead System Architect   :  Muhammad Danish
  Senior Developer        :  Muhammad Danish
  Core Stack              :  React 18 | Vite | Django 5 | FastAPI | PostgreSQL 16 | Redis
================================================================================
```

---

## 3. Technology Stack & System Components

| Layer | Component | Version | Purpose & Integration |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React | `18.3.1` | Single Page Application framework with concurrent rendering |
| **Frontend Build Engine** | Vite | `5.4.2` | Lightning-fast HMR and production bundle optimization |
| **State Management** | Redux Toolkit & RTK Query | `2.2.7` | Global UI state management & normalized API caching |
| **Core Backend** | Django & Django REST Framework | `5.0+` | Monolithic REST API engine & clinical business logic |
| **Notification Service** | FastAPI | `0.110+` | Async microservice for high-throughput dispatches |
| **WebSockets Engine** | Django Channels & Daphne | `4.0+` | Real-time OPD token queue broadcasting |
| **Primary Relational DB** | PostgreSQL | `16.0` | Primary ACID database with indexes on key clinical foreign keys |
| **In-Memory Store** | Redis | `7.0` | Caching engine, WebSockets layer, Celery job broker |
| **Task Queue** | Celery & Celery Beat | `5.3+` | Asynchronous task execution & cron scheduling |
| **API Gateway / Proxy** | Nginx | `1.25+` | SSL termination, reverse proxying, static file distribution |
| **Object Storage** | MinIO | `latest` | S3-compatible medical report & avatar storage |
| **Containerization** | Docker & Docker Compose | `v2+` | 10-container orchestrated stack |

---

## 4. Containerization & Service Topology Diagram

```mermaid
graph TD
    Client[📱 Client / Browser - React 18 SPA] -->|Port 80/3000| Nginx[🌐 Nginx Reverse Proxy / Gateway]
    
    Nginx -->|/ | Frontend[⚛️ React 18 + Vite Dev Server]
    Nginx -->|/api/v1/ | Backend[🐍 Django 5 REST API - Port 8000]
    Nginx -->|/ws/ | ASGI[⚡ Django Channels ASGI - WebSockets]
    Nginx -->|/notifications/ | FastAPI[🚀 FastAPI Notification Svc - Port 8001]
    Nginx -->|/media/ | MinIO[📦 MinIO S3 Document Storage - Port 9000/9001]
    
    Backend -->|Primary DB| Postgres[(🐘 PostgreSQL 16 DB)]
    Backend -->|Cache / Broker| Redis[(🔴 Redis 7 Cache & Broker)]
    ASGI -->|Channel Layer| Redis
    
    Redis --> Worker[⚙️ Celery Async Worker]
    Redis --> Beat[⏰ Celery Beat Periodic Scheduler]
    Worker --> Flower[📊 Celery Flower Dashboard - Port 5555]
    
    FastAPI --> SMS[📲 SMS Gateway - Twilio]
    FastAPI --> Email[📧 Email Service - SendGrid]
```

---

## 5. Role-Based Access Control (RBAC) Security Architecture

Security in HMS System is designed around JWT Bearer Tokens with custom role claims. Every incoming HTTP request to DRF undergoes permission checking via DRF Permission classes (`IsSuperAdmin`, `IsDoctor`, `IsNurse`, `IsPharmacist`, `IsLabTech`, `IsAccountant`, `IsHROfficer`, `IsPatient`).

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant React as React App
    participant DRF as Django Backend
    participant JWT as SimpleJWT Provider

    User->>React: Enters credentials (Email + Password)
    React->>DRF: POST /api/v1/auth/login/
    DRF->>JWT: Authenticate user & extract primary role
    JWT-->>DRF: Issue JWT Access (60m) + Refresh (7d) Tokens
    DRF-->>React: 200 OK + JWT Tokens + User Role Meta
    React->>React: Store tokens in localStorage & Redux State
    React->>User: Route to role-specific dashboard (/doctor/dashboard, etc.)
```

### Granular Matrix:

| Role | OPD Queue | Patient EMR | Prescriptions | Lab Results | Billing | Inventory | HR Roster |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `SUPER_ADMIN` | 🔄 Full | 🔄 Full | 🔄 Full | 🔄 Full | 🔄 Full | 🔄 Full | 🔄 Full |
| `ADMIN` | 🔄 Full | 👁️ View | 👁️ View | 👁️ View | 🔄 Full | 🔄 Full | 🔄 Full |
| `DOCTOR` | ✍️ Write | ✍️ Write | ✍️ Create | ✍️ Order | ❌ None | ❌ None | ❌ None |
| `NURSE` | 👁️ View | ✍️ Vitals | 👁️ View | 👁️ View | ❌ None | ❌ None | ❌ None |
| `RECEPTIONIST` | ✍️ Queue | ✍️ Register | ❌ None | ❌ None | ✍️ Initial | ❌ None | ❌ None |
| `PHARMACIST` | ❌ None | ❌ None | ✍️ Dispense | ❌ None | ❌ None | ✍️ Stock | ❌ None |
| `LAB_TECHNICIAN` | ❌ None | ❌ None | ❌ None | ✍️ Results | ❌ None | ❌ None | ❌ None |
| `HR_OFFICER` | ❌ None | ❌ None | ❌ None | ❌ None | ❌ None | ❌ None | 🔄 Roster |
| `ACCOUNTANT` | ❌ None | ❌ None | ❌ None | ❌ None | 🔄 Invoices | ❌ None | ❌ None |
| `PATIENT` | 👁️ Self | 👁️ Self | 👁️ Self | 👁️ Self | 👁️ Invoices | ❌ None | ❌ None |

---

## 6. Backend Domain Microservices & App Structure

The Django REST backend (`hms_backend/apps/`) is structured into 16 domain apps:

```
hms_backend/
├── config/                     # Settings (base.py, development.py, production.py), urls.py, asgi.py, wsgi.py
├── celery_config/              # Celery app initialization and periodic task definitions
├── channels_config/            # WebSocket JWT authentication middleware
└── apps/                       # Feature Domain Apps
    ├── analytics/              # Dashboard metrics, revenue stats, occupancy rates
    ├── appointments/           # Appointments, OPD queuing engine, WebSockets
    ├── authentication/         # Custom User, JWT tokens, RBAC roles & permissions
    ├── billing/                # Invoices, payments, JazzCash/Easypaisa gateways
    ├── blood_bank/             # Blood group inventory, donor registries, cross-match logs
    ├── core/                   # Shared models (TimeStampedModel), audit middleware
    ├── hr/                     # Staff directory, duty roster, attendance, payroll
    ├── inpatient/              # Ward management, bed allocation, admissions, ICU
    ├── inventory/              # Medical stock, purchase orders, reorder alerts
    ├── laboratory/             # Diagnostic tests, sample collection, report PDFs
    ├── notifications/          # System alerts, internal message channels
    ├── patients/               # Patient records, medical history, vitals, allergies
    ├── pharmacy/               # Drug catalog, prescriptions, batch inventory
    ├── reports/                # Report generation, PDF export utilities
    └── staff/                  # Doctor profiles, specialization, departments
```

---

## 7. Real-time WebSockets & Asynchronous Job Queues

### ⚡ Real-time WebSockets (Django Channels)
- **Consumer Endpoint**: `ws://localhost:8000/ws/opd/<department_id>/`
- **Authentication**: JWT token validated in handshakes via `channels_config.middleware.JWTAuthMiddleware`.
- **Functionality**: OPD Token creation, doctor call-next actions, and patient status updates are broadcast in under 50ms to all subscribed reception & doctor screens.

### ⚙️ Asynchronous Job Queue (Celery + Redis)
- **Celery Worker**: Executes non-blocking tasks asynchronously (email generation, SMS dispatching, PDF compilation).
- **Celery Beat Cron Schedules**:
  - `00:00 Daily`: Bed occupancy audit & daily hospital census.
  - `08:00 AM Daily`: Pharmacy batch expiry & low stock auto-scanner.
  - `09:00 AM Daily`: Automated appointment SMS reminder queue.

---

## 8. FastAPI Notification Microservice

Located at `fastapi_services/notifications`, this microservice provides dedicated async processing for external notification channels:
- **Twilio SMS Gateway**: Fast text messaging for patient appointments and queue alerts.
- **SendGrid Email Dispatcher**: Responsive HTML template dispatches.
- **Swagger Documentation**: Available at `http://localhost:8001/docs`.

---

## 9. Frontend Modular Architecture (React 18 + RTK Query)

The React single-page application (`hms_frontend/src/`) relies on feature folders and state management:

```
hms_frontend/src/
├── main.jsx                    # React entry point with Redux Provider
├── App.jsx                     # Root router container with Role Guards
├── index.css                   # Master CSS Design System & Utility classes
├── routes/                     # React Router v6 definitions
├── services/                   # RTK Query base API & WebSocket Service
├── shared/                     # Reusable UI components, Sidebar, Header, Modals
├── store/                      # Centralized Redux store configuration
└── modules/                    # 25 Domain Modules (analytics, appointments, auth, billing, patients, pharmacy, etc.)
```

---

## 10. Database Relational Schema & ER Diagram

```mermaid
erDiagram
    User ||--o{ UserRole : "has"
    Role ||--o{ UserRole : "assigned in"
    User ||--o{ Patient : "is (if PATIENT)"
    User ||--o{ Doctor : "is (if DOCTOR)"
    
    Department ||--o{ Doctor : "belongs to"
    Patient ||--o{ Appointment : "books"
    Doctor ||--o{ Appointment : "attends"
    
    Appointment ||--o| MedicalRecord : "generates"
    Doctor ||--o{ Prescription : "issues"
    Patient ||--o{ Prescription : "receives"
    Prescription ||--o{ PrescriptionItem : "contains"
    
    Patient ||--o{ Admission : "admitted in"
    Bed ||--o| Admission : "allocated to"
    Ward ||--o{ Bed : "contains"
    
    Patient ||--o{ Invoice : "billed"
    Invoice ||--o{ InvoiceItem : "includes"
    Invoice ||--o{ Payment : "settled via"
```

---

## 11. Master API Directory & WebSockets Specification

### 🔐 Authentication Module (`/api/v1/auth/`)
- `POST /api/v1/auth/login/` — Obtain JWT Access & Refresh token pair
- `POST /api/v1/auth/token/refresh/` — Refresh access token
- `POST /api/v1/auth/logout/` — Blacklist refresh token
- `GET/PUT /api/v1/auth/me/` — Retrieve or update current user profile

### 👤 Patient Module (`/api/v1/patients/`)
- `GET /api/v1/patients/` — List all registered patients (Paginated, Searchable)
- `POST /api/v1/patients/` — Register new patient
- `GET/PUT /api/v1/patients/<id>/` — Retrieve/update patient profile
- `GET /api/v1/patients/<id>/medical-history/` — EMR timeline history

### 📅 Appointments & OPD Queue (`/api/v1/appointments/`)
- `GET/POST /api/v1/appointments/` — List or book appointments
- `GET /api/v1/opd/queue/` — Live OPD queue token status
- `POST /api/v1/opd/call-next/` — Doctor calls next patient in queue

### 💊 Pharmacy & Prescriptions (`/api/v1/pharmacy/`)
- `GET/POST /api/v1/pharmacy/drugs/` — Inventory drug catalog
- `GET/POST /api/v1/pharmacy/prescriptions/` — Prescription list & creation
- `POST /api/v1/pharmacy/dispense/<id>/` — Dispense prescription & update inventory stock

### 🔬 Laboratory Module (`/api/v1/lab/`)
- `GET/POST /api/v1/lab/tests/` — Diagnostic tests catalog
- `GET/POST /api/v1/lab/requests/` — Lab orders queue
- `POST /api/v1/lab/results/<id>/` — Enter results & publish PDF report

### 💳 Billing & Payments (`/api/v1/billing/`)
- `GET/POST /api/v1/billing/invoices/` — Patient invoices
- `POST /api/v1/billing/jazzcash/initiate/` — Initiate JazzCash mobile payment
- `POST /api/v1/billing/easypaisa/initiate/` — Initiate EasyPaisa mobile payment

---

## 12. Local Setup, Docker Deployment & Vercel Guide

### Quick Execution Commands (Windows PowerShell)

```powershell
# Open root directory
cd "c:\Users\Administrator\Desktop\MEDCARE HOSIPTAL"

# Launch all containers via Docker Compose
docker-compose up -d --build

# Run backend locally (Alternative)
cd hms_backend
.\venv\Scripts\activate
python manage.py runserver 0.0.0.0:8000

# Run frontend locally (Alternative)
cd ..\hms_frontend
npm install
npm run dev
```

---

## 13. Troubleshooting & Diagnostics Guide

- **Port Conflicts**: Clear process occupying port `8000` via `taskkill /F /PID <PID>`.
- **Windows Encoding**: Execute `set PYTHONIOENCODING=utf-8` before running terminal commands containing special UTF-8 symbols.

---

*Architected & Maintained by **Muhammad Danish** — HMS System.*
