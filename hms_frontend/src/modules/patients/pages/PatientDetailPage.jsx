import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import {
  useGetPatientQuery,
  useGetPatientVitalsQuery,
  useAddVitalsMutation,
  useGetPatientAllergiesQuery,
  useAddAllergyMutation,
  useGetPatientMedicalRecordsQuery,
  useAddMedicalRecordMutation
} from '../services/patientApi'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  User,
  HeartPulse,
  AlertCircle,
  FileText,
  Phone,
  Plus,
  X,
  Activity,
  Calendar,
  ShieldAlert,
  Stethoscope
} from 'lucide-react'

import PatientDocumentManager from '../components/PatientDocumentManager'

export default function PatientDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('vitals')

  // Modals state
  const [showVitalsModal, setShowVitalsModal] = useState(false)
  const [showAllergyModal, setShowAllergyModal] = useState(false)
  const [showRecordModal, setShowRecordModal] = useState(false)

  // API Queries & Mutations
  const { data: patient, isLoading: isPatientLoading, error: patientError } = useGetPatientQuery(id)
  const { data: vitalsList, isLoading: isVitalsLoading } = useGetPatientVitalsQuery(id)
  const { data: allergiesList, isLoading: isAllergiesLoading } = useGetPatientAllergiesQuery(id)
  const { data: recordsList, isLoading: isRecordsLoading } = useGetPatientMedicalRecordsQuery(id)

  const [addVitals, { isLoading: isAddingVitals }] = useAddVitalsMutation()
  const [addAllergy, { isLoading: isAddingAllergy }] = useAddAllergyMutation()
  const [addMedicalRecord, { isLoading: isAddingRecord }] = useAddMedicalRecordMutation()

  // Form Handlers
  const handleVitalsSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      patientId: id,
      bp_systolic: fd.get('bp_systolic') ? parseInt(fd.get('bp_systolic')) : null,
      bp_diastolic: fd.get('bp_diastolic') ? parseInt(fd.get('bp_diastolic')) : null,
      pulse: fd.get('pulse') ? parseInt(fd.get('pulse')) : null,
      temperature: fd.get('temperature') ? parseFloat(fd.get('temperature')) : null,
      spo2: fd.get('spo2') ? parseInt(fd.get('spo2')) : null,
      weight: fd.get('weight') ? parseFloat(fd.get('weight')) : null,
      height: fd.get('height') ? parseFloat(fd.get('height')) : null,
      blood_glucose: fd.get('blood_glucose') ? parseFloat(fd.get('blood_glucose')) : null,
      notes: fd.get('notes') || '',
    }
    try {
      await addVitals(payload).unwrap()
      toast.success('Vitals recorded successfully!')
      setShowVitalsModal(false)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to add vitals record')
    }
  }

  const handleAllergySubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      patientId: id,
      allergen: fd.get('allergen'),
      allergen_type: fd.get('allergen_type'),
      reaction: fd.get('reaction'),
      severity: fd.get('severity'),
      is_active: true,
    }
    try {
      await addAllergy(payload).unwrap()
      toast.success('Allergy record added!')
      setShowAllergyModal(false)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to add allergy')
    }
  }

  const handleRecordSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      patientId: id,
      chief_complaint: fd.get('chief_complaint'),
      diagnosis: fd.get('diagnosis'),
      treatment_plan: fd.get('treatment_plan'),
      notes: fd.get('notes'),
    }
    try {
      await addMedicalRecord(payload).unwrap()
      toast.success('Medical Record (EMR) saved!')
      setShowRecordModal(false)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to save medical record')
    }
  }

  if (isPatientLoading) {
    return (
      <DashboardLayout title="Patient Profile">
        <div style={{ padding: '4rem', textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 1rem' }} />
          <p className="text-muted">Loading patient profile details...</p>
        </div>
      </DashboardLayout>
    )
  }

  if (patientError || !patient) {
    return (
      <DashboardLayout title="Patient Profile">
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <AlertCircle size={40} color="var(--color-accent-danger)" style={{ margin: '0 auto 1rem' }} />
          <h3 className="card-title" style={{ color: 'var(--color-accent-danger)' }}>Patient Not Found</h3>
          <p className="text-muted" style={{ marginTop: '0.5rem', marginBottom: '1.5rem' }}>The patient record does not exist or was removed.</p>
          <button className="btn btn-primary" onClick={() => navigate('/admin/patients')}>
            Back to Patients Directory
          </button>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title={`Patient Details — ${patient.full_name}`}>
      {/* Header & Back Action */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <ArrowLeft size={16} /> Back to Directory
        </button>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowVitalsModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <HeartPulse size={16} /> Record Vitals
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowRecordModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Stethoscope size={16} /> Add Medical Record
          </button>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="card" style={{ marginBottom: '1.5rem', background: 'var(--gradient-card)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}>
          <div style={{
            width: 72, height: 72,
            borderRadius: '50%',
            background: 'var(--gradient-primary)',
            color: '#ffffff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.8rem', fontWeight: 800, flexShrink: 0
          }}>
            {patient.full_name?.charAt(0) || 'P'}
          </div>

          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.6rem', fontWeight: 700, margin: 0 }}>
                {patient.full_name}
              </h1>
              <span className="badge badge-royal" style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>
                {patient.mrn}
              </span>
              {patient.is_vip && <span className="badge badge-warning">⭐ VIP</span>}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', marginTop: '0.5rem', fontSize: '0.85rem' }} className="text-muted">
              <span>👤 <strong>Age/Gender:</strong> {patient.age} yrs • {patient.gender === 'M' ? 'Male' : patient.gender === 'F' ? 'Female' : 'Other'}</span>
              <span>🩸 <strong>Blood Group:</strong> <span className="badge badge-info">{patient.blood_group || 'Not Specified'}</span></span>
              <span>📞 <strong>Phone:</strong> {patient.phone}</span>
              {patient.cnic && <span>🪪 <strong>CNIC:</strong> {patient.cnic}</span>}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
          <div>
            <span className="text-muted text-xs">RESIDENTIAL ADDRESS</span>
            <div style={{ fontSize: '0.85rem', fontWeight: 500, marginTop: '2px' }}>{patient.address || '—'}, {patient.city || ''}</div>
          </div>
          <div>
            <span className="text-muted text-xs">EMAIL ADDRESS</span>
            <div style={{ fontSize: '0.85rem', fontWeight: 500, marginTop: '2px' }}>{patient.email || 'None registered'}</div>
          </div>
          <div>
            <span className="text-muted text-xs">MARITAL STATUS</span>
            <div style={{ fontSize: '0.85rem', fontWeight: 500, marginTop: '2px', textTransform: 'capitalize' }}>{patient.marital_status || 'Single'}</div>
          </div>
          <div>
            <span className="text-muted text-xs">NATIONALITY</span>
            <div style={{ fontSize: '0.85rem', fontWeight: 500, marginTop: '2px' }}>{patient.nationality || 'Pakistani'}</div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--color-border)', marginBottom: '1.5rem' }}>
        <button
          className={`btn ${activeTab === 'vitals' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('vitals')}
          style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <HeartPulse size={16} /> Vitals Timeline ({vitalsList?.length || 0})
        </button>
        <button
          className={`btn ${activeTab === 'allergies' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('allergies')}
          style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <ShieldAlert size={16} /> Allergies ({allergiesList?.length || 0})
        </button>
        <button
          className={`btn ${activeTab === 'records' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('records')}
          style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <FileText size={16} /> Medical Records (EMR) ({recordsList?.length || 0})
        </button>
        <button
          className={`btn ${activeTab === 'documents' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('documents')}
          style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <FileText size={16} /> 📁 Documents & Files
        </button>
      </div>

      {/* TAB 1: VITALS TIMELINE */}
      {activeTab === 'vitals' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Patient Vitals History</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowVitalsModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Plus size={16} /> Record New Vitals
            </button>
          </div>

          {isVitalsLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
          ) : vitalsList?.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              No vitals recorded yet. Click "Record New Vitals" to add BP, Temperature, Pulse, and SpO2.
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Blood Pressure</th>
                    <th>Pulse</th>
                    <th>Temp</th>
                    <th>SpO2</th>
                    <th>Weight/Height</th>
                    <th>BMI</th>
                    <th>Glucose</th>
                    <th>Recorded By</th>
                  </tr>
                </thead>
                <tbody>
                  {vitalsList?.map((v) => (
                    <tr key={v.id}>
                      <td className="text-xs text-muted">{new Date(v.created_at).toLocaleString()}</td>
                      <td>
                        <strong style={{ color: 'var(--color-accent-primary)' }}>
                          {v.bp_systolic && v.bp_diastolic ? `${v.bp_systolic}/${v.bp_diastolic} mmHg` : '—'}
                        </strong>
                      </td>
                      <td>{v.pulse ? `${v.pulse} bpm` : '—'}</td>
                      <td>{v.temperature ? `${v.temperature} °C` : '—'}</td>
                      <td>{v.spo2 ? `${v.spo2}%` : '—'}</td>
                      <td className="text-xs">{v.weight ? `${v.weight} kg` : ''} {v.height ? `/ ${v.height} cm` : ''}</td>
                      <td>
                        {v.bmi ? <span className="badge badge-info">{v.bmi}</span> : '—'}
                      </td>
                      <td>{v.blood_glucose ? `${v.blood_glucose} mg/dL` : '—'}</td>
                      <td className="text-xs text-muted">{v.recorded_by_name || 'Staff'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALLERGIES */}
      {activeTab === 'allergies' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Known Patient Allergies</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowAllergyModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Plus size={16} /> Add Allergy
            </button>
          </div>

          {isAllergiesLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
          ) : allergiesList?.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              No known allergies reported for this patient.
            </div>
          ) : (
            <div className="form-grid">
              {allergiesList?.map((a) => (
                <div key={a.id} className="card" style={{ borderLeft: '4px solid var(--color-accent-danger)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <strong style={{ fontSize: '1rem', color: 'var(--color-accent-danger)' }}>{a.allergen}</strong>
                    <span className={`badge ${a.severity === 'severe' ? 'badge-danger' : 'badge-warning'}`}>
                      {a.severity}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>Type: {a.allergen_type || 'General'}</div>
                  <div style={{ fontSize: '0.85rem', marginTop: '0.4rem' }}><strong>Reaction:</strong> {a.reaction}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MEDICAL RECORDS / EMR */}
      {activeTab === 'records' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Electronic Medical Records (EMR)</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowRecordModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Plus size={16} /> Add Medical Record
            </button>
          </div>

          {isRecordsLoading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
          ) : recordsList?.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              No medical records/encounters documented yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {recordsList?.map((r) => (
                <div key={r.id} className="card" style={{ background: 'var(--color-bg-secondary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      Encounter Date: {new Date(r.created_at).toLocaleString()} • Attending: <strong>{r.created_by_name || 'Dr. Doctor'}</strong>
                    </span>
                  </div>
                  <div style={{ marginBottom: '0.5rem' }}>
                    <span className="text-muted text-xs">CHIEF COMPLAINT</span>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{r.chief_complaint}</div>
                  </div>
                  <div style={{ marginBottom: '0.5rem' }}>
                    <span className="text-muted text-xs">DIAGNOSIS</span>
                    <div style={{ color: 'var(--color-accent-primary)', fontWeight: 600 }}>{r.diagnosis}</div>
                  </div>
                  {r.treatment_plan && (
                    <div>
                      <span className="text-muted text-xs">TREATMENT PLAN</span>
                      <div style={{ fontSize: '0.85rem' }}>{r.treatment_plan}</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MEDICAL RECORDS & DOCUMENTS ARCHIVING */}
      {activeTab === 'documents' && (
        <PatientDocumentManager patientId={id} patientName={patient?.full_name} />
      )}

      {/* RECORD VITALS MODAL */}
      {showVitalsModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 550 }}>
            <div className="modal-header">
              <h3 className="card-title">Record Patient Vitals</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowVitalsModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleVitalsSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Systolic BP (mmHg)</label>
                    <input type="number" className="form-control" name="bp_systolic" placeholder="120" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Diastolic BP (mmHg)</label>
                    <input type="number" className="form-control" name="bp_diastolic" placeholder="80" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pulse Rate (bpm)</label>
                    <input type="number" className="form-control" name="pulse" placeholder="72" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Temperature (°C)</label>
                    <input type="number" step="0.1" className="form-control" name="temperature" placeholder="37.0" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SpO2 Oxygen (%)</label>
                    <input type="number" className="form-control" name="spo2" placeholder="98" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Glucose (mg/dL)</label>
                    <input type="number" step="0.1" className="form-control" name="blood_glucose" placeholder="105" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Weight (kg)</label>
                    <input type="number" step="0.1" className="form-control" name="weight" placeholder="70" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Height (cm)</label>
                    <input type="number" step="0.1" className="form-control" name="height" placeholder="175" />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowVitalsModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isAddingVitals}>
                  {isAddingVitals ? 'Saving Vitals...' : 'Save Vitals'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD ALLERGY MODAL */}
      {showAllergyModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3 className="card-title">Add Patient Allergy</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAllergyModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAllergySubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Allergen Name *</label>
                  <input className="form-control" name="allergen" placeholder="e.g. Penicillin, Peanuts" required />
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Allergen Type</label>
                    <input className="form-control" name="allergen_type" placeholder="Drug, Food, Environment" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Severity *</label>
                    <select className="form-control" name="severity" defaultValue="moderate">
                      <option value="mild">Mild</option>
                      <option value="moderate">Moderate</option>
                      <option value="severe">Severe</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Allergic Reaction *</label>
                  <textarea className="form-control" name="reaction" rows={2} placeholder="e.g. Rash, Anaphylaxis, Swelling" required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowAllergyModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isAddingAllergy}>
                  {isAddingAllergy ? 'Adding...' : 'Add Allergy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD MEDICAL RECORD MODAL */}
      {showRecordModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h3 className="card-title">Add Medical Record (EMR)</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowRecordModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleRecordSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Chief Complaint *</label>
                  <textarea className="form-control" name="chief_complaint" rows={2} placeholder="Patient's primary symptom or complaint..." required />
                </div>
                <div className="form-group">
                  <label className="form-label">Diagnosis *</label>
                  <input className="form-control" name="diagnosis" placeholder="Primary diagnosis e.g. Acute Viral Bronchitis" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Treatment Plan</label>
                  <textarea className="form-control" name="treatment_plan" rows={3} placeholder="Medications, rest, therapies recommended..." />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <input className="form-control" name="notes" placeholder="Follow-up notes or general comments" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowRecordModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isAddingRecord}>
                  {isAddingRecord ? 'Saving Record...' : 'Save Medical Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
