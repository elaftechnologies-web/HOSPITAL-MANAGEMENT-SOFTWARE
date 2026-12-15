import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { useCreateStaffMutation, useGetDepartmentsQuery } from '../services/staffApi'
import toast from 'react-hot-toast'
import { User, Stethoscope, Shield, CreditCard, UserPlus, ArrowLeft } from 'lucide-react'

export default function StaffRegisterPage() {
  const navigate = useNavigate()
  const { data: departments } = useGetDepartmentsQuery()
  const departmentsList = Array.isArray(departments) ? departments : departments?.results || []
  const [createStaff, { isLoading }] = useCreateStaffMutation()
  const { register, handleSubmit, watch, setError, formState: { errors } } = useForm({
    defaultValues: {
      role_name: 'DOCTOR',
      designation: 'consultant',
      employment_type: 'full_time',
      joining_date: new Date().toISOString().split('T')[0],
      consultation_fee: 2000
    }
  })

  const selectedRole = watch('role_name')

  const onSubmit = async (data) => {
    try {
      const payload = { ...data }
      if (!payload.cnic) delete payload.cnic
      if (!payload.license_no) delete payload.license_no
      if (!payload.pmdc_no) delete payload.pmdc_no

      const result = await createStaff(payload).unwrap()
      toast.success(`Staff member ${result.full_name || 'registered'} created! ID: ${result.employee_id}`)
      navigate('/admin/staff')
    } catch (err) {
      const serverErrors = err?.data
      if (typeof serverErrors === 'object' && serverErrors !== null) {
        Object.keys(serverErrors).forEach(field => {
          if (Array.isArray(serverErrors[field])) {
            setError(field, { type: 'server', message: serverErrors[field][0] })
          }
        })
        toast.error(serverErrors?.detail || 'Failed to create staff member. Check input errors.')
      } else {
        toast.error('Registration failed. Check network or server logs.')
      }
    }
  }

  return (
    <DashboardLayout title="Register New Staff Member">
      <div style={{ maxWidth: 850, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
              Register Staff Member
            </h1>
            <p className="text-muted text-sm" style={{ margin: 0 }}>Creates user account credentials & clinical staff profile</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Account Credentials & Role */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header" style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Shield size={20} color="var(--color-accent-primary)" />
                <h3 className="card-title">User Account & System Role</h3>
              </div>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Email Address (Login) *</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="doctor@medcare.com"
                  {...register('email', { required: 'Email address is required' })}
                />
                {errors.email && <span className="form-error">{errors.email.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Temporary Password *</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="••••••••"
                  {...register('password', { required: 'Password is required', minLength: { value: 6, message: 'Min 6 characters' } })}
                />
                {errors.password && <span className="form-error">{errors.password.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Role *</label>
                <select className="form-control" {...register('role_name', { required: 'Role is required' })}>
                  <option value="DOCTOR">Doctor (Clinical & EMR)</option>
                  <option value="NURSE">Nurse (Clinical & Vitals)</option>
                  <option value="RECEPTIONIST">Receptionist (Registration & OPD)</option>
                  <option value="PHARMACIST">Pharmacist (Prescriptions & Inventory)</option>
                  <option value="LAB_TECHNICIAN">Lab Technician (Laboratory Tests)</option>
                  <option value="ADMIN">System Administrator (Full Access)</option>
                </select>
              </div>
            </div>
          </div>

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
                <input className="form-control" placeholder="Dr. Kamran" {...register('first_name', { required: 'First name is required' })} />
                {errors.first_name && <span className="form-error">{errors.first_name.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input className="form-control" placeholder="Shah" {...register('last_name', { required: 'Last name is required' })} />
                {errors.last_name && <span className="form-error">{errors.last_name.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number *</label>
                <input className="form-control" placeholder="+923001234567" {...register('phone', { required: 'Phone is required' })} />
                {errors.phone && <span className="form-error">{errors.phone.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">CNIC / National Identity Card</label>
                <input className="form-control" placeholder="42101-1234567-1" {...register('cnic')} />
              </div>
            </div>
          </div>

          {/* Professional Details */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header" style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Stethoscope size={20} color="var(--color-accent-primary)" />
                <h3 className="card-title">Professional & Department Assignment</h3>
              </div>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Hospital Department *</label>
                <select className="form-control" {...register('department', { required: 'Department is required' })}>
                  <option value="">Select Department</option>
                  {departmentsList.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                  ))}
                </select>
                {errors.department && <span className="form-error">{errors.department.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Designation *</label>
                <select className="form-control" {...register('designation', { required: 'Designation is required' })}>
                  <option value="consultant">Consultant Doctor</option>
                  <option value="specialist">Specialist</option>
                  <option value="resident">Resident Doctor</option>
                  <option value="head_nurse">Head Nurse</option>
                  <option value="nurse">Staff Nurse</option>
                  <option value="receptionist">Receptionist</option>
                  <option value="pharmacist">Pharmacist</option>
                  <option value="lab_tech">Lab Technician</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Qualification *</label>
                <input className="form-control" placeholder="MBBS, FCPS Cardiology" {...register('qualification', { required: 'Qualification required' })} />
                {errors.qualification && <span className="form-error">{errors.qualification.message}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Experience (Years)</label>
                <input type="number" className="form-control" placeholder="8" {...register('experience_years')} />
              </div>
              <div className="form-group">
                <label className="form-label">PMDC Registration #</label>
                <input className="form-control" placeholder="PMDC-10492-P" {...register('pmdc_no')} />
              </div>
              <div className="form-group">
                <label className="form-label">License Number</label>
                <input className="form-control" placeholder="LIC-99238" {...register('license_no')} />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select className="form-control" {...register('employment_type')}>
                  <option value="full_time">Full Time</option>
                  <option value="part_time">Part Time</option>
                  <option value="visiting">Visiting Consultant</option>
                  <option value="contract">Contract</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Joining Date</label>
                <input type="date" className="form-control" {...register('joining_date')} />
              </div>

              {selectedRole === 'DOCTOR' && (
                <div className="form-group">
                  <label className="form-label">Consultation Fee (PKR) *</label>
                  <input type="number" className="form-control" placeholder="2000" {...register('consultation_fee', { required: 'Fee required for doctors' })} />
                  {errors.consultation_fee && <span className="form-error">{errors.consultation_fee.message}</span>}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={isLoading} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserPlus size={18} />
              {isLoading ? 'Creating Staff Member...' : 'Register Staff Member'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  )
}
