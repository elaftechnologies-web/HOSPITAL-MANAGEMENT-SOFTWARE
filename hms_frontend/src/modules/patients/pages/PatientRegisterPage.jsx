import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { useCreatePatientMutation } from '../services/patientApi'
import toast from 'react-hot-toast'
import { User, Phone, MapPin, HeartPulse, UserPlus, ArrowLeft } from 'lucide-react'

export default function PatientRegisterPage() {
  const navigate = useNavigate()
  const [createPatient, { isLoading }] = useCreatePatientMutation()
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    defaultValues: {
      nationality: 'Pakistani',
      marital_status: 'single',
      gender: 'M'
    }
  })

  const onSubmit = async (data) => {
    try {
      // Clean up empty optional fields
      const payload = { ...data }
      if (!payload.cnic) delete payload.cnic
      if (!payload.email) delete payload.email
      if (!payload.alternate_phone) delete payload.alternate_phone

      const result = await createPatient(payload).unwrap()
      toast.success(`Patient ${result.full_name || (result.first_name + ' ' + result.last_name)} registered! MRN: ${result.mrn}`)
      navigate(`../${result.id}`)
    } catch (err) {
      const serverErrors = err?.data
      if (typeof serverErrors === 'object' && serverErrors !== null) {
        Object.keys(serverErrors).forEach(field => {
          if (Array.isArray(serverErrors[field])) {
            setError(field, { type: 'server', message: serverErrors[field][0] })
          }
        })
        toast.error(serverErrors?.detail || serverErrors?.error?.message || 'Failed to register patient. Check field errors.')
      } else {
        toast.error('Registration failed. Please try again.')
      }
    }
  }

  return (
    <DashboardLayout title="Register New Patient">
      <div style={{ maxWidth: 850, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
              Register New Patient
            </h1>
            <p className="text-muted text-sm" style={{ margin: 0 }}>A unique Medical Record Number (MRN) will be automatically assigned</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Personal Info */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header" style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={20} color="var(--color-accent-primary)" />
                <h3 className="card-title">Personal Information</h3>
              </div>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input className="form-control" placeholder="e.g. Ahmed" {...register('first_name', { required: 'First name is required' })} />
                {errors.first_name && <span className="form-error">{errors.first_name.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input className="form-control" placeholder="e.g. Khan" {...register('last_name', { required: 'Last name is required' })} />
                {errors.last_name && <span className="form-error">{errors.last_name.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input type="date" className="form-control" {...register('dob', { required: 'Date of birth is required' })} />
                {errors.dob && <span className="form-error">{errors.dob.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Gender *</label>
                <select className="form-control" {...register('gender', { required: 'Gender is required' })}>
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="O">Other</option>
                </select>
                {errors.gender && <span className="form-error">{errors.gender.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Blood Group</label>
                <select className="form-control" {...register('blood_group')}>
                  <option value="">Unknown / Not Tested</option>
                  {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(bg => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">CNIC / Identity Card</label>
                <input
                  className="form-control"
                  placeholder="42101-1234567-1"
                  {...register('cnic', {
                    pattern: {
                      value: /^\d{5}-\d{7}-\d{1}$/,
                      message: 'Format must be XXXXX-XXXXXXX-X (13 digits with hyphens)'
                    }
                  })}
                />
                {errors.cnic && <span className="form-error">{errors.cnic.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Marital Status</label>
                <select className="form-control" {...register('marital_status')}>
                  <option value="single">Single</option>
                  <option value="married">Married</option>
                  <option value="divorced">Divorced</option>
                  <option value="widowed">Widowed</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Nationality</label>
                <input className="form-control" placeholder="Pakistani" {...register('nationality')} />
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header" style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Phone size={20} color="var(--color-accent-primary)" />
                <h3 className="card-title">Contact & Location</h3>
              </div>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Primary Phone *</label>
                <input
                  className="form-control"
                  placeholder="+923001234567"
                  {...register('phone', {
                    required: 'Primary phone is required',
                    pattern: {
                      value: /^\+?1?\d{9,15}$/,
                      message: 'Enter valid phone number e.g. +923001234567'
                    }
                  })}
                />
                {errors.phone && <span className="form-error">{errors.phone.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Alternate Phone</label>
                <input className="form-control" placeholder="+923009876543" {...register('alternate_phone')} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="patient@domain.com"
                  {...register('email', {
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: 'Invalid email address format'
                    }
                  })}
                />
                {errors.email && <span className="form-error">{errors.email.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-control" placeholder="Karachi" {...register('city')} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Residential Address *</label>
              <textarea className="form-control" rows={2} placeholder="House #, Street, Block/Sector, Area..." {...register('address', { required: 'Residential address is required' })} />
              {errors.address && <span className="form-error">{errors.address.message}</span>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={isLoading} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserPlus size={18} />
              {isLoading ? 'Registering Patient...' : 'Complete Registration'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  )
}
