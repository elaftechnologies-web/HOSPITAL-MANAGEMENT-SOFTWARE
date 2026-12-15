# 🏥 Hospital Management System (Frontend)

> **Modern, High-Performance Hospital Management Web Application**  
> Built with **React 18**, **Vite**, **Redux Toolkit**, **RTK Query**, and **Lucide React**.

---

## 🌐 Deploying to Vercel (Live Preview & Dummy Link)

This application supports **Standalone Interactive Demo Mode**. When deployed on Vercel, users can test and preview all hospital department dashboards without needing an active Django backend!

### 🚀 Option 1: Deploy via Vercel Website (Recommended)

1. Push your code to **GitHub** (or drag & drop `hms_frontend` on Vercel).
2. Go to **[vercel.com/new](https://vercel.com/new)** and import your repository.
3. In **Project Settings**:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `hms_frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **Deploy**. Vercel will automatically generate your live dummy preview link (e.g. `https://medcare-hospital-xxx.vercel.app`).

---

### 💻 Option 2: Deploy via Vercel CLI

1. Open your terminal inside the `hms_frontend` folder:
   ```bash
   cd hms_frontend
   npx vercel
   ```
2. Follow the prompt questions:
   - **Set up and deploy?**: `Y`
   - **Which scope?**: Select your Vercel account
   - **Link to existing project?**: `N`
   - **Project Name**: `medcare-hms-frontend`
   - **In which directory is your code located?**: `./`
3. Vercel will output your live preview link instantly!

> **Production Deployment Command**:
> ```bash
> npx vercel --prod
> ```

---

## ⚡ Quick Start (Local Development)

### 1. Prerequisites
- **Node.js**: v18.x or higher
- **npm**: v9.x or higher

### 2. Installation & Setup
```bash
# Navigate to the frontend directory
cd hms_frontend

# Install dependencies
npm install

# Start local development server
npm run dev
```

The app will start at `http://localhost:3000`.

---

## 🔐 Interactive Demo Login Accounts

When testing on Vercel or locally, click any of the **Quick Role Login** chips on the login page:

| Department Role | Quick Fill Credentials | Default Portal Route |
| :--- | :--- | :--- |
| 👑 **Super Admin** | `superadmin@medcare.com` | `/admin/dashboard` |
| 🔧 **Hospital Admin** | `admin@medcare.com` | `/admin/dashboard` |
| 🩺 **Doctor** | `doctor@medcare.com` | `/doctor/dashboard` |
| 👩‍⚕️ **Nurse** | `nurse@medcare.com` | `/doctor/dashboard` |
| 🏥 **Receptionist** | `receptionist@medcare.com` | `/reception/dashboard` |
| 🧪 **Lab Tech** | `labtech@medcare.com` | `/lab/dashboard` |
| 💊 **Pharmacist** | `pharmacist@medcare.com` | `/pharmacy/dashboard` |
| 👔 **HR Officer** | `hrofficer@medcare.com` | `/admin/hr` |
| 💰 **Accountant** | `accountant@medcare.com` | `/admin/billing` |
| 🤒 **Patient** | `patient@medcare.com` | `/patient/dashboard` |

---

## 🛠️ Build & Scripts

```bash
# Start Vite development server
npm run dev

# Build production bundle
npm run build

# Preview production build locally
npm run preview

# Run ESLint check
npm run lint
```

---

## 📁 Configuration Files

- `vercel.json`: Handles SPA client routing rewrites to `index.html` to prevent 404 errors on direct navigation.
- `vite.config.js`: Vite configuration, path aliases (`@/`, `@modules/`, `@shared/`), and dev proxy to Django backend at `http://localhost:8000`.
- `src/services/baseApi.js`: RTK Query base configuration and state management.

---

*Hospital Management Infrastructure — Web Frontend*
