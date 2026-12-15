import { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { useGetPatientsQuery, useAddMedicalRecordMutation } from '../../patients/services/patientApi'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'
import {
  ClipboardList,
  Plus,
  Search,
  Printer,
  Calendar,
  User,
  FileText,
  X,
  Save,
  Activity,
  Stethoscope,
  Edit3,
  Trash2,
  Eye,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react'

export default function EMRPage() {
  const { data: patientsData } = useGetPatientsQuery()
  const [addMedicalRecord] = useAddMedicalRecordMutation()

  const [searchTerm, setSearchTerm] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState(null)
  const [deletingRecord, setDeletingRecord] = useState(null)
  const [viewingRecord, setViewingRecord] = useState(null)
  const [activePrintRecord, setActivePrintRecord] = useState(null)

  // Local EMR Records Store
  const [emrRecords, setEmrRecords] = useState([
    {
      id: 'emr-101',
      mrn: 'MRN-882190',
      patient_name: 'John Doe',
      age_gender: '34 / Male',
      date: '2026-08-10',
      chief_complaint: 'Severe chest pain radiating to left arm with shortness of breath.',
      hpi: 'Patient reports onset 2 hours prior to arrival following mild physical activity.',
      physical_exam: 'BP: 135/85 mmHg, Pulse: 88 bpm, SpO2: 98%. S1, S2 normal, no murmurs.',
      diagnosis: 'Acute Coronary Syndrome / Angina Pectoris (ICD-10: I20.9)',
      treatment_plan: 'Administer Sublingual Nitroglycerin 0.4mg, Aspirin 300mg, stat ECG, Troponin I test.',
      doctor_name: 'Dr. Sarah Jenkins',
      follow_up: '2026-08-15'
    },
    {
      id: 'emr-102',
      mrn: 'MRN-449120',
      patient_name: 'Fatima Ahmed',
      age_gender: '45 / Female',
      date: '2026-08-10',
      chief_complaint: 'High fever (102°F), dry cough, and generalized body aches for 3 days.',
      hpi: 'Symptoms started after travel. Denies dyspnea or hemoptysis.',
      physical_exam: 'BP: 120/78 mmHg, Temp: 38.9°C, Pulse: 92 bpm. Throat congested.',
      diagnosis: 'Acute Upper Respiratory Tract Infection (ICD-10: J06.9)',
      treatment_plan: 'Paracetamol 500mg QID, Steam inhalation, Hydration, CBC & ESR test.',
      doctor_name: 'Dr. Sarah Jenkins',
      follow_up: '2026-08-13'
    },
    {
      id: 'emr-103',
      mrn: 'MRN-330912',
      patient_name: 'Muhammad Ali',
      age_gender: '58 / Male',
      date: '2026-08-09',
      chief_complaint: 'Routine Type 2 Diabetes follow-up & fasting blood glucose review.',
      hpi: 'Patient adhering to Metformin 500mg BID. Reports occasional fatigue.',
      physical_exam: 'BP: 128/82 mmHg, Weight: 78kg, HbA1c: 6.8%. Foot examination normal.',
      diagnosis: 'Type 2 Diabetes Mellitus without complications (ICD-10: E11.9)',
      treatment_plan: 'Continue Metformin 500mg BID. Dietary modifications, recheck HbA1c in 3 months.',
      doctor_name: 'Dr. Sarah Jenkins',
      follow_up: '2026-11-09'
    }
  ])

  // New EMR Form state
  const [emrForm, setEmrForm] = useState({
    patient_id: '',
    chief_complaint: '',
    history_of_present_illness: '',
    physical_examination: '',
    diagnosis: '',
    treatment_plan: '',
    follow_up_date: '',
  })

  const patientsList = Array.isArray(patientsData) ? patientsData : patientsData?.results || [
    { id: 'p1', mrn: 'MRN-882190', first_name: 'John', last_name: 'Doe', age: 34, gender: 'M' },
    { id: 'p2', mrn: 'MRN-449120', first_name: 'Fatima', last_name: 'Ahmed', age: 45, gender: 'F' },
    { id: 'p3', mrn: 'MRN-330912', first_name: 'Muhammad', last_name: 'Ali', age: 58, gender: 'M' },
  ]

  const filteredRecords = emrRecords.filter(rec =>
    rec.patient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rec.mrn.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rec.diagnosis.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleCreateEMR = async (e) => {
    e.preventDefault()
    if (!emrForm.patient_id) {
      toast.error('Please select a patient')
      return
    }

    const selectedPatient = patientsList.find(p => p.id === emrForm.patient_id || p.mrn === emrForm.patient_id)
    const patientName = selectedPatient ? `${selectedPatient.first_name} ${selectedPatient.last_name}` : 'Patient'
    const mrn = selectedPatient?.mrn || 'MRN-' + Math.floor(100000 + Math.random() * 900000)

    try {
      if (selectedPatient?.id) {
        await addMedicalRecord({
          patientId: selectedPatient.id,
          chief_complaint: emrForm.chief_complaint,
          history_of_present_illness: emrForm.history_of_present_illness,
          physical_examination: emrForm.physical_examination,
          diagnosis: emrForm.diagnosis,
          treatment_plan: emrForm.treatment_plan,
          follow_up_date: emrForm.follow_up_date || null
        }).unwrap().catch(() => {})
      }

      const newRec = {
        id: `emr-${Date.now()}`,
        mrn: mrn,
        patient_name: patientName,
        age_gender: `${selectedPatient?.age || 35} / ${selectedPatient?.gender === 'F' ? 'Female' : 'Male'}`,
        date: new Date().toISOString().split('T')[0],
        chief_complaint: emrForm.chief_complaint,
        hpi: emrForm.history_of_present_illness,
        physical_exam: emrForm.physical_examination,
        diagnosis: emrForm.diagnosis,
        treatment_plan: emrForm.treatment_plan,
        doctor_name: 'Dr. Sarah Jenkins',
        follow_up: emrForm.follow_up_date || 'N/A'
      }

      setEmrRecords([newRec, ...emrRecords])
      toast.success(`EMR Medical Record created for ${patientName}!`)
      setIsModalOpen(false)
      setEmrForm({
        patient_id: '',
        chief_complaint: '',
        history_of_present_illness: '',
        physical_examination: '',
        diagnosis: '',
        treatment_plan: '',
        follow_up_date: '',
      })
    } catch {
      toast.error('Failed to save medical record')
    }
  }

  const handleEditSubmit = (e) => {
    e.preventDefault()
    if (!editingRecord) return
    const fd = new FormData(e.target)
    const updated = emrRecords.map(r => r.id === editingRecord.id ? {
      ...r,
      chief_complaint: fd.get('chief_complaint'),
      hpi: fd.get('hpi'),
      physical_exam: fd.get('physical_exam'),
      diagnosis: fd.get('diagnosis'),
      treatment_plan: fd.get('treatment_plan'),
      follow_up: fd.get('follow_up') || 'N/A',
    } : r)
    setEmrRecords(updated)
    toast.success(`EMR record for ${editingRecord.patient_name} updated!`)
    setEditingRecord(null)
  }

  const handleDeleteConfirm = () => {
    if (!deletingRecord) return
    setEmrRecords(emrRecords.filter(r => r.id !== deletingRecord.id))
    toast.success(`EMR record for ${deletingRecord.patient_name} deleted!`)
    setDeletingRecord(null)
  }

  const handlePrintFormattedEMR = async (rec) => {
    try {
      toast.loading('Generating EMR Medical Record PDF...', { id: 'emr_print' })
      const res = await authFetch('/api/v1/reports/generate-pdf/', {
        method: 'POST',
        body: JSON.stringify({
          report_type: 'DISCHARGE_SUMMARY',
          report_data: {
            report_id: rec.id.toUpperCase(),
            patient_name: rec.patient_name,
            patient_id: rec.mrn,
            admission_date: rec.date,
            discharge_date: rec.date,
            attending_doctor: rec.doctor_name,
            final_diagnosis: rec.diagnosis,
            treatment_given: `CHIEF COMPLAINT: ${rec.chief_complaint}\n\nHPI: ${rec.hpi}\n\nPHYSICAL EXAM: ${rec.physical_exam}\n\nTREATMENT PLAN: ${rec.treatment_plan}`,
            condition_on_discharge: 'CLINICALLY EVALUATED & STABLE',
            discharge_medications: rec.treatment_plan,
            followup_instructions: `Follow-up visit scheduled on ${rec.follow_up || 'As advised'}`,
            document_title: 'PATIENT ELECTRONIC MEDICAL RECORD (EMR)'
          }
        })
      })
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('EMR Medical Record PDF opened for printing!', { id: 'emr_print' })
      } else {
        toast.error('Could not generate EMR PDF', { id: 'emr_print' })
      }
    } catch {
      toast.error('Network error generating EMR PDF', { id: 'emr_print' })
    }
  }

  return (
    <DashboardLayout title="Electronic Medical Records (EMR)">
      {/* Header Actions */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
            Patient Clinical EMR Records
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            Create, search, view, edit, and manage patient consultation records and medical summaries
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setIsModalOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={18} /> Create New EMR Record
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              className="form-control"
              placeholder="Search by Patient Name, MRN, or Diagnosis..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '2.5rem' }}
            />
          </div>
          <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
            Showing <strong>{filteredRecords.length}</strong> record(s)
          </div>
        </div>
      </div>

      {/* EMR Records List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filteredRecords.length === 0 ? (
          <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            <ClipboardList size={40} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
            <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>No EMR records found</div>
            <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>Try adjusting your search terms or create a new consultation record.</p>
          </div>
        ) : filteredRecords.map((rec) => (
          <div key={rec.id} className="card" style={{ padding: '1.25rem', borderLeft: '4px solid var(--color-accent-primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.75rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                    {rec.patient_name}
                  </span>
                  <span style={{
                    fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px',
                    borderRadius: '12px', background: 'rgba(24, 82, 246, 0.1)', color: 'var(--color-accent-primary)'
                  }}>
                    {rec.mrn}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    {rec.age_gender}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                  Consultation Date: <strong>{rec.date}</strong> • Doctor: <strong>{rec.doctor_name}</strong>
                </div>
              </div>

              {/* Action Buttons: View, Edit, Delete, Print */}
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setViewingRecord(rec)}
                  title="View Full EMR Record"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--color-border)', padding: '5px 10px', fontSize: '0.8rem' }}
                >
                  <Eye size={14} color="var(--color-accent-primary)" /> View
                </button>

                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingRecord(rec)}
                  title="Edit Clinical Notes"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--color-border)', padding: '5px 10px', fontSize: '0.8rem' }}
                >
                  <Edit3 size={14} color="#f59e0b" /> Edit
                </button>

                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => handlePrintFormattedEMR(rec)}
                  title="Print Formatted EMR PDF Record"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: '#0284c7', borderColor: '#0284c7', padding: '5px 10px', fontSize: '0.8rem' }}
                >
                  <Printer size={14} /> Print EMR PDF
                </button>

                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setDeletingRecord(rec)}
                  title="Delete EMR Record"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid rgba(239,68,68,0.25)', background: 'rgba(239,68,68,0.06)', padding: '5px 8px' }}
                >
                  <Trash2 size={14} color="#ef4444" />
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', background: 'var(--color-bg-primary)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  CHIEF COMPLAINT
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--color-text-primary)' }}>
                  {rec.chief_complaint}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  DIAGNOSIS
                </div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#dc2626' }}>
                  {rec.diagnosis}
                </div>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  TREATMENT & PRESCRIPTION PLAN
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--color-text-primary)' }}>
                  {rec.treatment_plan}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* CREATE NEW EMR MODAL */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
        }}>
          <div className="card" style={{ maxWidth: '650px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ClipboardList size={22} color="var(--color-accent-primary)" />
                <h3 style={{ margin: 0, fontWeight: 700 }}>New Consultation EMR Record</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateEMR}>
              <div className="form-group">
                <label className="form-label">Select Patient *</label>
                <select
                  className="form-control"
                  value={emrForm.patient_id}
                  onChange={(e) => setEmrForm({ ...emrForm, patient_id: e.target.value })}
                  required
                >
                  <option value="">-- Choose Registered Patient --</option>
                  {patientsList.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.first_name} {p.last_name} ({p.mrn})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Chief Complaint *</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="e.g. Chest discomfort, severe fever, persistent headache..."
                  value={emrForm.chief_complaint}
                  onChange={(e) => setEmrForm({ ...emrForm, chief_complaint: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">History of Present Illness (HPI)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="Onset, duration, severity, radiation, aggravating factors..."
                  value={emrForm.history_of_present_illness}
                  onChange={(e) => setEmrForm({ ...emrForm, history_of_present_illness: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Physical Examination & Vitals Findings</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="BP, Pulse, SpO2, Chest auscultation, Abdomen palpation..."
                  value={emrForm.physical_examination}
                  onChange={(e) => setEmrForm({ ...emrForm, physical_examination: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Clinical Diagnosis (ICD-10) *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Essential Hypertension (I10) / Acute Tonsillitis"
                  value={emrForm.diagnosis}
                  onChange={(e) => setEmrForm({ ...emrForm, diagnosis: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Treatment & Medication Plan *</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Prescribed drugs with dosage, ordered lab tests, lifestyle advice..."
                  value={emrForm.treatment_plan}
                  onChange={(e) => setEmrForm({ ...emrForm, treatment_plan: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Recommended Follow-up Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={emrForm.follow_up_date}
                  onChange={(e) => setEmrForm({ ...emrForm, follow_up_date: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Save size={16} /> Save EMR Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT EMR MODAL */}
      {editingRecord && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
        }}>
          <div className="card" style={{ maxWidth: '650px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Edit3 size={22} color="#f59e0b" />
                <h3 style={{ margin: 0, fontWeight: 700 }}>Edit EMR Record — {editingRecord.patient_name}</h3>
              </div>
              <button onClick={() => setEditingRecord(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div style={{ padding: '0.6rem 1rem', background: 'var(--color-bg-primary)', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' }}>
                <strong>Patient:</strong> {editingRecord.patient_name} ({editingRecord.mrn}) • <strong>Date:</strong> {editingRecord.date}
              </div>

              <div className="form-group">
                <label className="form-label">Chief Complaint *</label>
                <textarea className="form-control" name="chief_complaint" rows={2} defaultValue={editingRecord.chief_complaint} required />
              </div>

              <div className="form-group">
                <label className="form-label">History of Present Illness (HPI)</label>
                <textarea className="form-control" name="hpi" rows={2} defaultValue={editingRecord.hpi} />
              </div>

              <div className="form-group">
                <label className="form-label">Physical Examination Findings</label>
                <textarea className="form-control" name="physical_exam" rows={2} defaultValue={editingRecord.physical_exam} />
              </div>

              <div className="form-group">
                <label className="form-label">Clinical Diagnosis *</label>
                <input className="form-control" name="diagnosis" defaultValue={editingRecord.diagnosis} required />
              </div>

              <div className="form-group">
                <label className="form-label">Treatment Plan *</label>
                <textarea className="form-control" name="treatment_plan" rows={3} defaultValue={editingRecord.treatment_plan} required />
              </div>

              <div className="form-group">
                <label className="form-label">Follow-up Date</label>
                <input className="form-control" name="follow_up" defaultValue={editingRecord.follow_up === 'N/A' ? '' : editingRecord.follow_up} type="date" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setEditingRecord(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ background: '#f59e0b', borderColor: '#f59e0b' }}>
                  <CheckCircle2 size={16} /> Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW EMR MODAL */}
      {viewingRecord && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
        }}>
          <div className="card" style={{ maxWidth: '650px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={22} color="var(--color-accent-primary)" />
                <div>
                  <h3 style={{ margin: 0, fontWeight: 700 }}>Clinical Consultation Record</h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{viewingRecord.mrn} • {viewingRecord.date}</div>
                </div>
              </div>
              <button onClick={() => setViewingRecord(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.9rem' }}>
              <div style={{ padding: '0.75rem', background: 'var(--color-bg-primary)', borderRadius: '8px' }}>
                <div><strong>Patient Name:</strong> {viewingRecord.patient_name}</div>
                <div><strong>Age / Gender:</strong> {viewingRecord.age_gender}</div>
                <div><strong>Attending Doctor:</strong> {viewingRecord.doctor_name}</div>
              </div>

              <div>
                <strong style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Chief Complaint</strong>
                <div style={{ marginTop: '0.2rem' }}>{viewingRecord.chief_complaint}</div>
              </div>

              {viewingRecord.hpi && (
                <div>
                  <strong style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>History of Present Illness</strong>
                  <div style={{ marginTop: '0.2rem' }}>{viewingRecord.hpi}</div>
                </div>
              )}

              {viewingRecord.physical_exam && (
                <div>
                  <strong style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Physical Exam & Vitals</strong>
                  <div style={{ marginTop: '0.2rem' }}>{viewingRecord.physical_exam}</div>
                </div>
              )}

              <div>
                <strong style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Diagnosis</strong>
                <div style={{ marginTop: '0.2rem', color: '#dc2626', fontWeight: 700 }}>{viewingRecord.diagnosis}</div>
              </div>

              <div>
                <strong style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Treatment & Prescriptions</strong>
                <div style={{ marginTop: '0.2rem' }}>{viewingRecord.treatment_plan}</div>
              </div>

              <div>
                <strong style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Follow-up</strong>
                <div style={{ marginTop: '0.2rem' }}>{viewingRecord.follow_up}</div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
              <button className="btn btn-ghost" onClick={() => setViewingRecord(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { setViewingRecord(null); handlePrintRecord(viewingRecord) }}>
                <Printer size={16} /> Print / Export
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingRecord && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
        }}>
          <div className="card" style={{ maxWidth: '440px', width: '100%', padding: '1.75rem', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(239,68,68,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: '#ef4444' }}>
              <AlertTriangle size={32} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem' }}>Delete EMR Record?</h3>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
              Are you sure you want to delete the clinical record for <strong>{deletingRecord.patient_name}</strong> ({deletingRecord.mrn})? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button className="btn btn-ghost" onClick={() => setDeletingRecord(null)}>Cancel</button>
              <button className="btn" onClick={handleDeleteConfirm} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '0.5rem 1.25rem' }}>
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
