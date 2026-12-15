import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { setCredentials } from '../store/authSlice'
import { useLoginMutation } from '../services/authApi'
import {
  Mail, Lock, Eye, EyeOff, Shield, Activity,
  Users, ClipboardList, HeartPulse, Loader2,
  CheckCircle2, XCircle, ChevronRight, Crown,
  ShieldCheck, Stethoscope, Hospital, FlaskConical,
  Pill, CreditCard, Briefcase, User, Receipt
} from 'lucide-react'

const ROLE_ROUTES = {
  SUPER_ADMIN:    '/admin/dashboard',
  ADMIN:          '/admin/dashboard',
  DOCTOR:         '/doctor/dashboard',
  NURSE:          '/doctor/dashboard',
  RECEPTIONIST:   '/reception/dashboard',
  PHARMACIST:     '/pharmacy/dashboard',
  LAB_TECHNICIAN: '/lab/dashboard',
  HR_OFFICER:     '/admin/hr',
  ACCOUNTANT:     '/admin/billing',
  PATIENT:        '/patient/dashboard',
}

const DEMO_ACCOUNTS = [
  { role: 'Super Admin',  email: 'superadmin@medcare.com',   pass: 'Admin@12345',   icon: Crown,        color: '#f59e0b', bgGlow: 'rgba(245, 158, 11, 0.15)' },
  { role: 'Admin',        email: 'admin@medcare.com',        pass: 'Admin@12345',   icon: ShieldCheck,  color: '#6366f1', bgGlow: 'rgba(99, 102, 241, 0.15)' },
  { role: 'Doctor',       email: 'doctor@medcare.com',       pass: 'Doctor@12345',  icon: Stethoscope,  color: '#06b6d4', bgGlow: 'rgba(6, 182, 212, 0.15)' },
  { role: 'Receptionist', email: 'receptionist@medcare.com', pass: 'Recept@12345',  icon: Hospital,     color: '#10b981', bgGlow: 'rgba(16, 185, 129, 0.15)' },
  { role: 'Lab Tech',     email: 'labtech@medcare.com',      pass: 'Lab@12345',     icon: FlaskConical, color: '#8b5cf6', bgGlow: 'rgba(139, 92, 246, 0.15)' },
  { role: 'Pharmacist',   email: 'pharmacist@medcare.com',   pass: 'Pharma@12345',  icon: Pill,         color: '#ec4899', bgGlow: 'rgba(236, 72, 153, 0.15)' },
  { role: 'Nurse',        email: 'nurse@medcare.com',        pass: 'Nurse@12345',   icon: HeartPulse,   color: '#14b8a6', bgGlow: 'rgba(20, 184, 166, 0.15)' },
  { role: 'Accountant',   email: 'accountant@medcare.com',   pass: 'Account@12345', icon: Receipt,      color: '#f97316', bgGlow: 'rgba(249, 115, 22, 0.15)' },
  { role: 'HR Officer',   email: 'hrofficer@medcare.com',    pass: 'Hr@12345',      icon: Briefcase,    color: '#84cc16', bgGlow: 'rgba(132, 204, 22, 0.15)' },
  { role: 'Patient',      email: 'patient@medcare.com',      pass: 'Patient@12345', icon: User,         color: '#3b82f6', bgGlow: 'rgba(59, 130, 246, 0.15)' },
]

export default function LoginPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [login, { isLoading }] = useLoginMutation()
  const [form, setForm]           = useState({ email: '', password: '' })
  const [error, setError]         = useState('')
  const [showPass, setShowPass]   = useState(false)
  const [focusEmail, setFocusEmail]   = useState(false)
  const [focusPass, setFocusPass]     = useState(false)
  const [selectedRole, setSelectedRole] = useState(null)

  const handleQuickFill = (acc) => {
    setForm({ email: acc.email, password: acc.pass })
    setSelectedRole(acc.role)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const result = await login({ email: form.email.trim(), password: form.password }).unwrap()
      const user = result.user || {}
      const role = user.role || user.roles?.[0] || 'ADMIN'
      navigate(ROLE_ROUTES[role] || '/admin/dashboard')
    } catch (err) {
      const isFetchError = err?.status === 'FETCH_ERROR' || (typeof err?.error === 'string' && err?.error?.includes('Failed to fetch'))
      const matchedAccount = DEMO_ACCOUNTS.find(a => a.email.toLowerCase() === form.email.trim().toLowerCase())
      
      if (isFetchError) {
        // Fallback for Vercel Live Demo / Standalone Mode without active Django server
        let role = 'ADMIN'
        if (matchedAccount) {
          const roleMap = {
            'Super Admin': 'SUPER_ADMIN',
            'Admin': 'ADMIN',
            'Doctor': 'DOCTOR',
            'Nurse': 'NURSE',
            'Receptionist': 'RECEPTIONIST',
            'Pharmacist': 'PHARMACIST',
            'Lab Tech': 'LAB_TECHNICIAN',
            'HR Officer': 'HR_OFFICER',
            'Accountant': 'ACCOUNTANT',
            'Patient': 'PATIENT',
          }
          role = roleMap[matchedAccount.role] || 'ADMIN'
        }
        dispatch(setCredentials({
          access: 'demo_token_vercel',
          refresh: 'demo_refresh_token_vercel',
          user: {
            id: 999,
            email: form.email.trim(),
            first_name: matchedAccount?.role || selectedRole || 'Demo',
            last_name: 'User',
            role: role,
            roles: [role]
          }
        }))
        navigate(ROLE_ROUTES[role] || '/admin/dashboard')
        return
      }

      const msg =
        err?.data?.error?.message ||
        err?.data?.detail ||
        err?.data?.non_field_errors?.[0] ||
        'Invalid email or password. Please check your credentials.'
      setError(msg)
    }
  }

  const inputStyle = (focused) => ({
    display: 'flex', alignItems: 'center', gap: '0.65rem',
    background: 'rgba(255,255,255,0.05)',
    border: `1.5px solid ${error && !focused ? 'rgba(248,113,113,0.5)' : focused ? '#3b82f6' : 'rgba(255,255,255,0.1)'}`,
    borderRadius: '12px', padding: '0 1rem',
    transition: 'all 0.2s',
    boxShadow: focused ? '0 0 0 3px rgba(59, 130, 246, 0.2)' : 'none',
  })

  return (
    <div style={{ minHeight: '100vh', display: 'flex', fontFamily: "'Inter', sans-serif" }}>

      {/* ── LEFT: Doctor Photo Panel ── */}
      <div style={{ flex: '1.1', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <img src="/doctors-team.jpg" alt="Hospital team"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top' }} />

        {/* Gradient overlays */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg, rgba(6,20,45,0.2) 0%, rgba(6,20,45,0.5) 45%, rgba(6,20,45,0.93) 100%)' }} />
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '280px', background: 'linear-gradient(to top, rgba(0,199,159,0.15) 0%, transparent 100%)' }} />

        {/* Top Logo */}
        <div style={{ position: 'absolute', top: '2.5rem', left: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.8rem', zIndex: 2 }}>
          <div style={{ width: 50, height: 50, background: 'linear-gradient(135deg, #2563eb, #a78bfa)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 28px rgba(37,99,235,0.5)' }}>
            <HeartPulse size={26} color="#fff" strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ color: '#fff', fontWeight: 900, fontSize: '1.15rem', letterSpacing: '0.05em' }}>HMS SYSTEM</div>
            <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.7rem', fontWeight: 600, letterSpacing: '0.05em' }}>ENTERPRISE HEALTHCARE PLATFORM</div>
          </div>
        </div>

        {/* Bottom text */}
        <div style={{ position: 'relative', zIndex: 2, padding: '0 2.5rem 3rem', maxWidth: 500 }}>
          <h2 style={{ color: '#fff', fontWeight: 900, fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)', lineHeight: 1.25, marginBottom: '0.9rem' }}>
            Trusted by <span style={{ color: '#c4b5fd' }}>Professionals</span>,<br />
            Built for <span style={{ color: '#60a5fa' }}>Excellence</span>
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.9rem', lineHeight: 1.7, marginBottom: '1.6rem' }}>
            A complete hospital management platform connecting doctors, reception, lab, pharmacy, and administration in one seamless workflow.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            {[
              { Icon: Users, text: 'Multi-Role Access' },
              { Icon: Activity, text: 'Live OPD Queue' },
              { Icon: ClipboardList, text: 'E-Prescriptions' },
              { Icon: Shield, text: 'Secure & HIPAA-Ready' },
            ].map(({ Icon, text }, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.18)', borderRadius: '30px', padding: '0.4rem 0.95rem', color: '#fff', fontSize: '0.8rem', fontWeight: 600 }}>
                <Icon size={14} />
                {text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT: Login Form Panel ── */}
      <div style={{ flex: 1, minWidth: 420, maxWidth: 520, background: '#0a0f1e', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2.5rem', position: 'relative', overflow: 'hidden' }}>
        {/* Glow blobs */}
        <div style={{ position: 'absolute', top: -130, right: -130, width: 340, height: 340, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,199,159,0.07) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -100, left: -100, width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,148,255,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ width: '100%', maxWidth: 400, position: 'relative', zIndex: 1 }}>

          {/* Online Badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(59, 130, 246, 0.12)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '20px', padding: '0.3rem 0.9rem', marginBottom: '1.2rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6', boxShadow: '0 0 8px #3b82f6', display: 'inline-block', animation: 'blink 2s infinite' }} />
            <span style={{ color: '#60a5fa', fontSize: '0.78rem', fontWeight: 700 }}>System Online</span>
          </div>

          <h1 style={{ color: '#fff', fontWeight: 900, fontSize: '2rem', lineHeight: 1.2, marginBottom: '0.35rem' }}>Welcome Back 👋</h1>
          <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.88rem', marginBottom: '1.75rem' }}>Sign in to HMS System</p>

          {/* Error Banner */}
          {error && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: '12px', padding: '0.75rem 1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'flex-start', gap: '0.6rem', animation: 'shake 0.4s ease' }}>
              <XCircle size={18} color="#f87171" style={{ flexShrink: 0, marginTop: 1 }} />
              <span style={{ color: '#f87171', fontSize: '0.86rem', fontWeight: 600, lineHeight: 1.45 }}>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem' }}>Email Address</label>
              <div style={inputStyle(focusEmail)}>
                <Mail size={17} color={focusEmail ? '#3b82f6' : 'rgba(255,255,255,0.3)'} />
                <input
                  type="email"
                  placeholder="your@email.com"
                  value={form.email}
                  onChange={e => { setForm(f => ({ ...f, email: e.target.value })); setError('') }}
                  onFocus={() => setFocusEmail(true)}
                  onBlur={() => setFocusEmail(false)}
                  required
                  style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#fff', fontSize: '0.92rem', padding: '0.82rem 0', fontFamily: 'inherit' }}
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem' }}>Password</label>
              <div style={inputStyle(focusPass)}>
                <Lock size={17} color={focusPass ? '#3b82f6' : 'rgba(255,255,255,0.3)'} />
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={e => { setForm(f => ({ ...f, password: e.target.value })); setError('') }}
                  onFocus={() => setFocusPass(true)}
                  onBlur={() => setFocusPass(false)}
                  required
                  style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#fff', fontSize: '0.92rem', padding: '0.82rem 0', fontFamily: 'inherit' }}
                />
                <button type="button" onClick={() => setShowPass(v => !v)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.35)', display: 'flex', padding: 0, transition: 'color 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.color = '#3b82f6'}
                  onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.35)'}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Sign In Button */}
            <button type="submit" disabled={isLoading}
              style={{ width: '100%', padding: '0.9rem', background: isLoading ? 'rgba(37,99,235,0.45)' : 'linear-gradient(135deg, #2563eb 0%, #3b82f6 50%, #a78bfa 100%)', border: 'none', borderRadius: '12px', color: '#fff', fontWeight: 800, fontSize: '1rem', cursor: isLoading ? 'not-allowed' : 'pointer', letterSpacing: '0.02em', boxShadow: '0 4px 22px rgba(37,99,235,0.35)', transition: 'all 0.18s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontFamily: 'inherit' }}
              onMouseEnter={e => { if (!isLoading) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 8px 30px rgba(37,99,235,0.5)' } }}
              onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 22px rgba(37,99,235,0.35)' }}
            >
              {isLoading
                ? <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> Signing in...</>
                : <><Shield size={17} /> Sign In to System</>
              }
            </button>
          </form>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '1.4rem 0 1rem' }}>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
            <span style={{ color: 'rgba(255,255,255,0.28)', fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap' }}>QUICK ROLE LOGIN</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
          </div>

          {/* Role Chips Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.45rem', marginBottom: '1rem' }}>
            {DEMO_ACCOUNTS.map(acc => {
              const isSelected = selectedRole === acc.role
              const IconComp = acc.icon
              return (
                <button key={acc.role} type="button" onClick={() => handleQuickFill(acc)}
                  title={`${acc.email}\nPassword: ${acc.pass}`}
                  style={{
                    padding: '0.55rem 0.25rem',
                    borderRadius: '12px',
                    border: `1.5px solid ${isSelected ? acc.color : 'rgba(255,255,255,0.08)'}`,
                    background: isSelected ? `${acc.color}22` : 'rgba(255,255,255,0.03)',
                    color: isSelected ? acc.color : 'rgba(255,255,255,0.7)',
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.35rem',
                    transition: 'all 0.2s ease',
                    lineHeight: 1.2,
                    fontFamily: 'inherit',
                    backdropFilter: 'blur(8px)',
                    boxShadow: isSelected ? `0 0 16px ${acc.color}40` : 'none',
                  }}
                  onMouseEnter={e => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = acc.color
                      e.currentTarget.style.color = acc.color
                      e.currentTarget.style.background = `${acc.color}15`
                      e.currentTarget.style.boxShadow = `0 4px 14px ${acc.color}25`
                    }
                    e.currentTarget.style.transform = 'translateY(-2px)'
                  }}
                  onMouseLeave={e => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'
                      e.currentTarget.style.color = 'rgba(255,255,255,0.7)'
                      e.currentTarget.style.background = 'rgba(255,255,255,0.03)'
                      e.currentTarget.style.boxShadow = 'none'
                    } else {
                      e.currentTarget.style.boxShadow = `0 0 16px ${acc.color}40`
                    }
                    e.currentTarget.style.transform = ''
                  }}
                >
                  <div style={{
                    width: 28,
                    height: 28,
                    borderRadius: '8px',
                    background: isSelected ? `${acc.color}35` : acc.bgGlow,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: acc.color,
                    transition: 'transform 0.2s ease',
                  }}>
                    <IconComp size={16} strokeWidth={2.2} />
                  </div>
                  {acc.role}
                </button>
              )
            })}
          </div>

          {/* Selected Account Info */}
          {selectedRole && (
            <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '10px', padding: '0.6rem 0.9rem', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={15} color="#3b82f6" />
                <div>
                  <div style={{ color: '#60a5fa', fontWeight: 700, fontSize: '0.79rem' }}>{selectedRole} selected</div>
                  <div style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.7rem' }}>{form.email}</div>
                </div>
              </div>
              <button onClick={() => { setSelectedRole(null); setForm({ email: '', password: '' }) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.35)', display: 'flex', padding: '2px' }}>
                <XCircle size={16} />
              </button>
            </div>
          )}

          <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.7rem', textAlign: 'center' }}>
            © 2025 HMS System
          </p>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; }
        input::placeholder { color: rgba(255,255,255,0.22) !important; }
        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 100px #0d1525 inset !important;
          -webkit-text-fill-color: #fff !important;
          caret-color: #fff;
        }
        @keyframes blink { 0%,100% { opacity:1; } 50% { opacity:0.35; } }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes shake {
          0%,100% { transform: translateX(0); }
          20%,60%  { transform: translateX(-5px); }
          40%,80%  { transform: translateX(5px); }
        }
        @media (max-width: 820px) {
          .login-photo-panel { display: none !important; }
        }
      `}</style>
    </div>
  )
}
