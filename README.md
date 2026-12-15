# 🏥 HMS System

> **Enterprise-Grade Multi-Department Hospital Infrastructure & Clinical Platform**  
> **Lead Software Architect & Senior Full-Stack Developer**: **Muhammad Danish**

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=black)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.2-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Django](https://img.shields.io/badge/Django-5.0+-092E20?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![DRF](https://img.shields.io/badge/Django_REST_Framework-3.14+-red?logo=django&logoColor=white)](https://www.django-rest-framework.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16.0-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7.0-DC382D?logo=redis&logoColor=white)](https://redis.io/)
[![Celery](https://img.shields.io/badge/Celery-5.3+-37B24D?logo=celery&logoColor=white)](https://docs.celeryq.dev/)
[![Docker](https://img.shields.io/badge/Docker_Compose-v2+-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 👨‍💻 Developer & Lead Architect

| Developer | Role | System Responsibilities |
| :--- | :--- | :--- |
| **Muhammad Danish** | **Lead System Architect & Senior Developer** | Full-Stack Architecture Design, Microservices Integration, Real-Time WebSockets Engine, RBAC Security System, Database Schema & ERD, Custom React Modular Component System |

---

## 📌 Executive Summary & Master Navigation

**HMS System** is a hospital management platform for clinical operations, Outpatient Department (OPD) queueing, Inpatient admissions (IPD), electronic medical records (EMR), pharmacy inventory, laboratory test dispatch, staff HR management, and medical billing.

- 📚 **[Master System Documentation](file:///c:/Users/Administrator/Desktop/MEDCARE%20HOSIPTAL/DOCUMENTATION.md)** — In-depth architectural specification, ERD, RBAC permissions matrix, & API catalog.
- 🔑 **[Accounts & Login Credentials](file:///c:/Users/Administrator/Desktop/MEDCARE%20HOSIPTAL/ACCOUNTS.md)** — Pre-seeded role-based login accounts.
- 🌐 **[Frontend Vercel Deployment Guide](file:///c:/Users/Administrator/Desktop/MEDCARE%20HOSIPTAL/hms_frontend/README.md)** — Guide for hosting live interactive preview builds on Vercel.
- 📁 **[Project Directory File Tree](file:///c:/Users/Administrator/Desktop/MEDCARE%20HOSIPTAL/PROJECT_FILE_TREE.md)** — Complete source code file tree index.

---

## 🏗️ System Architecture & Infrastructure Topology

Designed by **Muhammad Danish**, HMS System utilizes a hybrid decoupled microservices and modular backend architecture. Nginx functions as the primary reverse proxy and API gateway routing requests to the React single-page application, Django REST core, FastAPI notifications, ASGI WebSockets, and MinIO S3 storage.

```mermaid
graph TD
    Client[📱 Client / Browser - React 18 SPA] -->|Port 80 / 3000| Nginx Gateway[🌐 Nginx Reverse Proxy / Gateway]
    
    Nginx Gateway -->|/ | Frontend[⚛️ React 18 + Vite Dev Server]
    Nginx Gateway -->|/api/v1/ | Backend[🐍 Django 5 REST Core API - Port 8000]
    Nginx Gateway -->|/ws/ | ASGI[⚡ Django Channels ASGI - WebSockets]
    Nginx Gateway -->|/notifications/ | FastAPI[🚀 FastAPI Notification Microservice - Port 8001]
    Nginx Gateway -->|/media/ | MinIO[📦 MinIO S3 Object Storage - Port 9000/9001]
    
    Backend -->|Primary Relational DB| Postgres[(🐘 PostgreSQL 16 Database)]
    Backend -->|Cache Layer & Broker| Redis[(🔴 Redis 7 In-Memory Cache)]
    ASGI -->|WebSockets Channel Layer| Redis
    
    Redis --> CeleryWorker[⚙️ Celery Worker - Async Job Execution]
    Redis --> CeleryBeat[⏰ Celery Beat - Periodic Task Scheduler]
    CeleryWorker --> Flower[📊 Celery Flower Monitor - Port 5555]
    
    FastAPI --> SMS Gateway[📲 Twilio SMS Gateway API]
    FastAPI --> Email Service[📧 SendGrid HTML Email Dispatcher]
```

---

## 💻 Comprehensive Technology Stack

| Layer | Technology | Version | Purpose & Integration |
| :--- | :--- | :--- | :--- |
| **Frontend Core** | React | `18.3.1` | Modular Single Page Application UI engine |
| **Build Tooling** | Vite | `5.4.2` | Hot Module Replacement (HMR) and optimized bundling |
| **State & API Cache** | Redux Toolkit & RTK Query | `2.2.7` | Centralized global application state and API query caching |
| **Core Backend** | Django & DRF | `5.0+` | Enterprise RESTful API services & domain business logic |
| **Async Microservice** | FastAPI | `0.110+` | Asynchronous notification microservice |
| **Real-time Engine** | Django Channels & Daphne | `4.0+` | WebSocket service for live OPD queueing and notifications |
| **Primary Database** | PostgreSQL | `16.0` | Relational ACID-compliant medical data store |
| **In-Memory Store** | Redis | `7.0` | Cache layer, Celery task broker, WebSocket channel store |
| **Background Queue** | Celery & Celery Beat | `5.3+` | Asynchronous job execution and automated cron scheduling |
| **API Gateway** | Nginx | `1.25+` | SSL termination, reverse proxying, static media routing |
| **Object Storage** | MinIO | `latest` | S3-compatible medical image, PDF report & document store |
| **Containerization** | Docker & Docker Compose | `v2+` | Multi-container orchestrated execution (10 services) |

---

## 📦 Domain Modules & Application Structure

### Backend Domain Apps (`hms_backend/apps/`)
Developed with domain-driven modular separation:
1. `analytics` — Hospital executive dashboards, bed occupancy trends, financial revenue reporting.
2. `appointments` — OPD booking, doctor schedule slots, automated token generation, WebSockets live queue.
3. `authentication` — Custom User Model, JWT Token Pair authorization, 10-Role RBAC permission system.
4. `billing` — Patient invoices, line item charges, JazzCash & EasyPaisa payment gateway integrations.
5. `blood_bank` — Donor management, blood group inventory, cross-match testing & request tracking.
6. `core` — Abstract base models (`TimeStampedModel`), audit logging, exception handling middleware.
7. `hr` — Staff personnel files, duty roster management, attendance logging, payroll processing.
8. `inpatient` — Ward allocation, bed management (General, Semi-Private, ICU, Ventilator), admission & discharge.
9. `inventory` — Medical equipment, clinical supplies, stock level tracking, low-stock reorder triggers.
10. `laboratory` — Lab test catalog, specimen collection, result entry, PDF lab report generator.
11. `notifications` — Internal alert queues, system broadcast messages, push dispatchers.
12. `patients` — Patient master index (PMI), Electronic Medical Records (EMR), allergies, vital signs.
13. `pharmacy` — Drug catalog, batch numbers, expiry dates, prescription fulfillment & auto-stock deduction.
14. `reports` — Automated daily/monthly operational reports, PDF & Excel export engines.
15. `staff` — Doctor profiles, specialization mapping, consultation fee configuration.

### Frontend Feature Modules (`hms_frontend/src/modules/`)
Constructed with React modular feature architecture across 25 domain modules:
`ambulance`, `analytics`, `appointments`, `auth`, `billing`, `blood_bank`, `cssd`, `emergency`, `equipment`, `feedback`, `hr`, `inpatient`, `insurance`, `inventory`, `laboratory`, `maternity`, `notifications`, `ot` (Operation Theatre), `patients`, `pharmacy`, `procurement`, `radiology`, `referrals`, `settings`, `staff`.

---

## 🔐 Role-Based Access Control (RBAC) Matrix

HMS System strictly enforces permission scoping across 10 distinct hospital roles:

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Clinician
    participant React as React 18 SPA
    participant DRF as DRF Auth Engine
    participant JWT as SimpleJWT Provider

    User->>React: Submit Login (Email + Password)
    React->>DRF: POST /api/v1/auth/login/
    DRF->>JWT: Validate & Extract Primary Role
    JWT-->>DRF: Issue Access (60m) & Refresh (7d) Tokens
    DRF-->>React: 200 OK + JWT Tokens + User Profile & Role Metadata
    React->>React: Save Session in Redux + localStorage
    React->>User: Redirect to Role-Gated Dashboard (/doctor/dashboard, etc.)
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

## ⚡ Quick Start & Deployment Guide

### Active Service Endpoints & Ports

- ⚛️ **Frontend (React + Vite)**: [http://localhost:3000/](http://localhost:3000/)
- 🐍 **Backend (Django REST API)**: [http://localhost:8000/](http://localhost:8000/)
- 📖 **Swagger API Docs**: [http://localhost:8000/api/v1/docs/](http://localhost:8000/api/v1/docs/)
- ⚙️ **Django Admin Portal**: [http://localhost:8000/django-admin/](http://localhost:8000/django-admin/)
- 🚀 **FastAPI Microservice Docs**: [http://localhost:8001/docs](http://localhost:8001/docs)
- 📊 **Celery Flower Dashboard**: [http://localhost:5555/](http://localhost:5555/)
- 📦 **MinIO Storage Console**: [http://localhost:9001/](http://localhost:9001/)

---

### Option A: Containerized Execution with Docker Compose (Recommended)

```powershell
# Open terminal in project root
cd "c:\Users\Administrator\Desktop\MEDCARE HOSIPTAL"

# Build and start all 10 services in detached mode
docker-compose up -d --build

# Seed initial roles and demo accounts
docker-compose exec backend python manage.py create_default_roles
docker-compose exec backend python manage.py seed_dummy_accounts

# Create custom Django Superuser
docker-compose exec backend python manage.py createsuperuser
```

---

### Option B: Local Execution (Without Docker)

#### Step 1: Launch Backend Server (Django REST API)
```powershell
cd "c:\Users\Administrator\Desktop\MEDCARE HOSIPTAL\hms_backend"

# Activate Virtual Environment
.\venv\Scripts\activate

# Apply migrations & seed initial database state
cmd /c "set PYTHONIOENCODING=utf-8 && python manage.py create_default_roles"
cmd /c "set PYTHONIOENCODING=utf-8 && python manage.py seed_dummy_accounts"

# Launch Django REST API on port 8000
python manage.py runserver 0.0.0.0:8000
```

#### Step 2: Launch Frontend Server (React + Vite)
```powershell
cd "c:\Users\Administrator\Desktop\MEDCARE HOSIPTAL\hms_frontend"

# Install NPM dependencies
npm install

# Start Vite modern dev server
npm run dev
# Accessible live at http://localhost:3000/
```

---

### Option C: Deploying Live Interactive Preview on Vercel

The React frontend includes a built-in **Interactive Demo Mode** allowing full exploration without a backend requirement.

```bash
cd hms_frontend
npx vercel
```
Follow the quick interactive prompt to complete deployment and receive your shareable `.vercel.app` URL.

---

## 🔑 Pre-Configured Test Accounts & Login Credentials

> **Login Portal**: [http://localhost:3000/login](http://localhost:3000/login)  
> *Note: Demo accounts are seeded only when `SEED_DEMO_DATA=true` and use the password configured in `DEMO_PASSWORD`. Role quick-select chips are shown only when `VITE_DEMO_MODE=true`.*

| Role | Email Address | Password | Portal Dashboard Route |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin@medcare.com` | `DEMO_PASSWORD` | `/admin/dashboard` |
| **Hospital Admin** | `admin@medcare.com` | `DEMO_PASSWORD` | `/admin/dashboard` |
| **Doctor** | `doctor@medcare.com` | `DEMO_PASSWORD` | `/doctor/dashboard` |
| **Nurse** | `nurse@medcare.com` | `DEMO_PASSWORD` | `/doctor/dashboard` |
| **Receptionist** | `receptionist@medcare.com` | `DEMO_PASSWORD` | `/reception/dashboard` |
| **Pharmacist** | `pharmacist@medcare.com` | `DEMO_PASSWORD` | `/pharmacy/dashboard` |
| **Lab Technician** | `labtech@medcare.com` | `DEMO_PASSWORD` | `/lab/dashboard` |
| **HR Officer** | `hrofficer@medcare.com` | `DEMO_PASSWORD` | `/admin/hr` |
| **Accountant** | `accountant@medcare.com` | `DEMO_PASSWORD` | `/admin/billing` |
| **Patient** | `patient@medcare.com` | `DEMO_PASSWORD` | `/patient/dashboard` |

---

## 🗄️ Database Schema & Entity-Relationship Architecture

```mermaid
erDiagram
    USER ||--o{ USER_ROLE : "assigned"
    ROLE ||--o{ USER_ROLE : "defines"
    USER ||--o| PATIENT : "is (if PATIENT)"
    USER ||--o| DOCTOR : "is (if DOCTOR)"
    
    DEPARTMENT ||--o{ DOCTOR : "employs"
    PATIENT ||--o{ APPOINTMENT : "schedules"
    DOCTOR ||--o{ APPOINTMENT : "attends"
    
    APPOINTMENT ||--o| MEDICAL_RECORD : "generates"
    DOCTOR ||--o{ PRESCRIPTION : "authorizes"
    PATIENT ||--o{ PRESCRIPTION : "receives"
    PRESCRIPTION ||--o{ PRESCRIPTION_ITEM : "contains"
    
    PATIENT ||--o{ ADMISSION : "undergoes"
    BED ||--o| ADMISSION : "assigned to"
    WARD ||--o{ BED : "houses"
    
    PATIENT ||--o{ INVOICE : "billed via"
    INVOICE ||--o{ INVOICE_ITEM : "includes"
    INVOICE ||--o{ PAYMENT : "settled with"
```

---

## 📄 License & Architectural Credits

**HMS System**  
Designed, Architected, and Developed by **Muhammad Danish**.  
Released under the [MIT License](LICENSE).
