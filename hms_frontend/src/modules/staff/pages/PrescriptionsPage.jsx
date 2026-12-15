import { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { useGetPatientsQuery } from '../../patients/services/patientApi'
import { useGetMedicinesQuery } from '../../pharmacy/services/pharmacyApi'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'
import {
  Pill,
  Plus,
  Search,
  Printer,
  Trash2,
  X,
  Save,
  User,
  Clock,
  FileSpreadsheet,
  CheckCircle2,
  Edit3,
  Eye,
  AlertTriangle
} from 'lucide-react'

export default function PrescriptionsPage() {
  const { data: patientsData } = useGetPatientsQuery()
  const { data: medicinesData } = useGetMedicinesQuery()

  const [searchTerm, setSearchTerm] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRx, setEditingRx] = useState(null)
  const [deletingRx, setDeletingRx] = useState(null)
  const [viewingRx, setViewingRx] = useState(null)
  const [activePrintRx, setActivePrintRx] = useState(null)

  // Local Prescriptions state
  const [prescriptions, setPrescriptions] = useState([
    {
      id: 'rx-201',
      rx_number: 'RX-2026-00891',
      patient_name: 'John Doe',
      mrn: 'MRN-882190',
      date: '2026-08-10',
      doctor_name: 'Dr. Sarah Jenkins',
      diagnosis: 'Acute Coronary Syndrome',
      medicines: [
        { name: 'Aspirin (Disprin)', dosage: '300mg', frequency: '1-0-0 Stat', duration: '1 Day', instructions: 'Chew immediately' },
        { name: 'Clopidogrel (Plavix)', dosage: '75mg', frequency: '1-0-0 Morning', duration: '30 Days', instructions: 'Take after breakfast' },
        { name: 'Atorvastatin (Lipitor)', dosage: '40mg', frequency: '0-0-1 Night', duration: '30 Days', instructions: 'At bedtime' },
      ],
      notes: 'Avoid heavy physical exertion. Follow up in 1 week.'
    },
    {
      id: 'rx-202',
      rx_number: 'RX-2026-00892',
      patient_name: 'Fatima Ahmed',
      mrn: 'MRN-449120',
      date: '2026-08-10',
      doctor_name: 'Dr. Sarah Jenkins',
      diagnosis: 'Upper Respiratory Infection',
      medicines: [
        { name: 'Paracetamol (Panadol)', dosage: '500mg', frequency: '1-1-1 TDS', duration: '5 Days', instructions: 'After meals' },
        { name: 'Augmentin', dosage: '625mg', frequency: '1-0-1 BID', duration: '5 Days', instructions: 'Complete full course' },
      ],
      notes: 'Drink plenty of warm fluids.'
    }
  ])

  // New Prescription Form
  const [rxForm, setRxForm] = useState({
    patient_id: '',
    diagnosis: '',
    notes: '',
    medicines: [
      { name: '', dosage: '', frequency: '1-0-1 After meals', duration: '5 Days', instructions: '' }
    ]
  })

  const patientsList = Array.isArray(patientsData) ? patientsData : patientsData?.results || [
    { id: 'p1', mrn: 'MRN-882190', first_name: 'John', last_name: 'Doe' },
    { id: 'p2', mrn: 'MRN-449120', first_name: 'Fatima', last_name: 'Ahmed' },
  ]

  const drugCatalogue = Array.isArray(medicinesData) ? medicinesData : medicinesData?.results || [
    { id: 'm1', name: 'Paracetamol 500mg' },
    { id: 'm2', name: 'Amoxicillin 500mg' },
    { id: 'm3', name: 'Augmentin 625mg' },
    { id: 'm4', name: 'Omeprazole 20mg' },
    { id: 'm5', name: 'Ibuprofen 400mg' },
  ]

  const handleAddDrugRow = (isEdit = false) => {
    if (isEdit) {
      setEditingRx(r => ({
        ...r,
        medicines: [...r.medicines, { name: '', dosage: '', frequency: '1-0-1 After meals', duration: '5 Days', instructions: '' }]
      }))
    } else {
      setRxForm(f => ({
        ...f,
        medicines: [...f.medicines, { name: '', dosage: '', frequency: '1-0-1 After meals', duration: '5 Days', instructions: '' }]
      }))
    }
  }

  const handleRemoveDrugRow = (index, isEdit = false) => {
    if (isEdit) {
      setEditingRx(r => ({
        ...r,
        medicines: r.medicines.filter((_, i) => i !== index)
      }))
    } else {
      setRxForm(f => ({
        ...f,
        medicines: f.medicines.filter((_, i) => i !== index)
      }))
    }
  }

  const handlePrintRx = async (rx) => {
    try {
      toast.loading(`Generating printable PDF for ${rx.rx_number || 'Prescription'}...`, { id: 'rx_pdf' })
      const res = await authFetch(`/api/v1/reports/prescription/${rx.id || 'demo'}/pdf/`)
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('Prescription PDF opened for printing!', { id: 'rx_pdf' })
      } else {
        toast.error('Failed to generate Prescription PDF', { id: 'rx_pdf' })
      }
    } catch {
      toast.error('Network error generating PDF', { id: 'rx_pdf' })
    }
  }

  const handleDrugChange = (index, field, value, isEdit = false) => {
    if (isEdit) {
      const updated = [...editingRx.medicines]
      updated[index][field] = value
      setEditingRx(r => ({ ...r, medicines: updated }))
    } else {
      const updated = [...rxForm.medicines]
      updated[index][field] = value
      setRxForm(f => ({ ...f, medicines: updated }))
    }
  }

  const handleCreatePrescription = (e) => {
    e.preventDefault()
    if (!rxForm.patient_id) {
      toast.error('Please select a patient')
      return
    }
    if (rxForm.medicines.some(m => !m.name)) {
      toast.error('Please specify drug names for all medicines')
      return
    }

    const selectedPatient = patientsList.find(p => p.id === rxForm.patient_id || p.mrn === rxForm.patient_id)
    const patientName = selectedPatient ? `${selectedPatient.first_name} ${selectedPatient.last_name}` : 'Patient'
    const mrn = selectedPatient?.mrn || 'MRN-' + Math.floor(100000 + Math.random() * 900000)

    const newRx = {
      id: `rx-${Date.now()}`,
      rx_number: `RX-2026-${Math.floor(10000 + Math.random() * 90000)}`,
      patient_name: patientName,
      mrn: mrn,
      date: new Date().toISOString().split('T')[0],
      doctor_name: 'Dr. Sarah Jenkins',
      diagnosis: rxForm.diagnosis || 'Clinical Prescription',
      medicines: rxForm.medicines,
      notes: rxForm.notes,
    }

    setPrescriptions([newRx, ...prescriptions])
    toast.success(`Prescription issued successfully for ${patientName}!`)
    setIsModalOpen(false)
    setRxForm({
      patient_id: '',
      diagnosis: '',
      notes: '',
      medicines: [{ name: '', dosage: '', frequency: '1-0-1 After meals', duration: '5 Days', instructions: '' }]
    })
  }

  const handleEditSubmit = (e) => {
    e.preventDefault()
    if (!editingRx) return
    const updated = prescriptions.map(rx => rx.id === editingRx.id ? editingRx : rx)
    setPrescriptions(updated)
    toast.success(`Prescription ${editingRx.rx_number} updated!`)
    setEditingRx(null)
  }

  const handleDeleteConfirm = () => {
    if (!deletingRx) return
    setPrescriptions(prescriptions.filter(rx => rx.id !== deletingRx.id))
    toast.success(`Prescription ${deletingRx.rx_number} deleted!`)
    setDeletingRx(null)
  }

  const filteredPrescriptions = prescriptions.filter(rx =>
    rx.patient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rx.rx_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rx.mrn.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <DashboardLayout title="Prescriptions (RX)">
      {/* Header */}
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
            Digital Prescriptions (RX)
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            Generate electronic prescriptions, edit medication plans, and export printable RX slips
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setIsModalOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={18} /> Issue New Prescription
        </button>
      </div>

      {/* Search Bar */}
      <div className="card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--color-text-muted)' }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search Prescriptions by Patient, RX #, or MRN..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
      </div>

      {/* Prescriptions List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filteredPrescriptions.length === 0 ? (
          <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            <Pill size={40} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
            <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>No prescriptions found</div>
          </div>
        ) : filteredPrescriptions.map(rx => (
          <div key={rx.id} className="card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>{rx.patient_name}</span>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, padding: '2px 8px', borderRadius: '12px', background: 'rgba(24, 82, 246, 0.1)', color: 'var(--color-accent-primary)' }}>
                    {rx.rx_number}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    MRN: {rx.mrn}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                  Diagnosis: <strong>{rx.diagnosis}</strong> • Prescribed on <strong>{rx.date}</strong> by <strong>{rx.doctor_name}</strong>
                </div>
              </div>

              {/* Action Buttons: View, Edit, Delete, Print */}
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setViewingRx(rx)}
                  title="View Details"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--color-border)', padding: '5px 10px', fontSize: '0.8rem' }}
                >
                  <Eye size={14} color="var(--color-accent-primary)" /> View
                </button>

                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingRx(JSON.parse(JSON.stringify(rx)))}
                  title="Edit Prescription"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--color-border)', padding: '5px 10px', fontSize: '0.8rem' }}
                >
                  <Edit3 size={14} color="#f59e0b" /> Edit
                </button>

                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => handlePrintRx(rx)}
                  title="Print RX Slip"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', border: '1px solid var(--color-border)', padding: '5px 10px', fontSize: '0.8rem' }}
                >
                  <Printer size={14} /> Print
                </button>

                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setDeletingRx(rx)}
                  title="Delete Prescription"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid rgba(239,68,68,0.25)', background: 'rgba(239,68,68,0.06)', padding: '5px 8px' }}
                >
                  <Trash2 size={14} color="#ef4444" />
                </button>
              </div>
            </div>

            {/* Medicines List Table */}
            <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'var(--color-bg-primary)', textAlign: 'left', borderBottom: '1px solid var(--color-border)' }}>
                    <th style={{ padding: '8px 12px' }}>Medicine Name</th>
                    <th style={{ padding: '8px 12px' }}>Dosage</th>
                    <th style={{ padding: '8px 12px' }}>Frequency</th>
                    <th style={{ padding: '8px 12px' }}>Duration</th>
                    <th style={{ padding: '8px 12px' }}>Instructions</th>
                  </tr>
                </thead>
                <tbody>
                  {rx.medicines.map((m, idx) => (
                    <tr key={idx} style={{ borderBottom: idx < rx.medicines.length - 1 ? '1px solid var(--color-border)' : 'none' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 600, color: 'var(--color-accent-primary)' }}>💊 {m.name}</td>
                      <td style={{ padding: '8px 12px' }}>{m.dosage}</td>
                      <td style={{ padding: '8px 12px' }}>{m.frequency}</td>
                      <td style={{ padding: '8px 12px' }}>{m.duration}</td>
                      <td style={{ padding: '8px 12px', color: 'var(--color-text-muted)' }}>{m.instructions || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {rx.notes && (
              <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                <strong>Doctor Notes:</strong> {rx.notes}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* CREATE NEW PRESCRIPTION MODAL */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
        }}>
          <div className="card" style={{ maxWidth: '750px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Pill size={22} color="var(--color-accent-primary)" />
                <h3 style={{ margin: 0, fontWeight: 700 }}>Issue Electronic Prescription (RX)</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreatePrescription}>
              <div className="form-group">
                <label className="form-label">Select Patient *</label>
                <select
                  className="form-control"
                  value={rxForm.patient_id}
                  onChange={(e) => setRxForm({ ...rxForm, patient_id: e.target.value })}
                  required
                >
                  <option value="">-- Choose Patient --</option>
                  {patientsList.map(p => (
                    <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.mrn})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Clinical Diagnosis *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Acute Bronchitis / Gastroenteritis"
                  value={rxForm.diagnosis}
                  onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })}
                  required
                />
              </div>

              <div style={{ marginTop: '1.5rem', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label" style={{ margin: 0, fontWeight: 700 }}>Prescribed Medicines</label>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleAddDrugRow(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--color-border)' }}>
                  <Plus size={14} /> Add Medicine Row
                </button>
              </div>

              {rxForm.medicines.map((med, idx) => (
                <div key={idx} style={{ background: 'var(--color-bg-primary)', padding: '0.75rem', borderRadius: '8px', marginBottom: '0.75rem', display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr 1fr auto', gap: '0.5rem', alignItems: 'center' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Drug Name (e.g. Panadol)"
                    value={med.name}
                    onChange={(e) => handleDrugChange(idx, 'name', e.target.value, false)}
                    required
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Dosage (500mg)"
                    value={med.dosage}
                    onChange={(e) => handleDrugChange(idx, 'dosage', e.target.value, false)}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Frequency (1-0-1)"
                    value={med.frequency}
                    onChange={(e) => handleDrugChange(idx, 'frequency', e.target.value, false)}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Duration (5d)"
                    value={med.duration}
                    onChange={(e) => handleDrugChange(idx, 'duration', e.target.value, false)}
                  />
                  {rxForm.medicines.length > 1 && (
                    <button type="button" onClick={() => handleRemoveDrugRow(idx, false)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}

              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label className="form-label">Doctor Special Instructions & Advice</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="e.g. Take with food, drink plenty of water, return if fever persists..."
                  value={rxForm.notes}
                  onChange={(e) => setRxForm({ ...rxForm, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Save size={16} /> Issue Prescription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PRESCRIPTION MODAL */}
      {editingRx && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
        }}>
          <div className="card" style={{ maxWidth: '750px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Edit3 size={22} color="#f59e0b" />
                <h3 style={{ margin: 0, fontWeight: 700 }}>Edit Prescription — {editingRx.rx_number}</h3>
              </div>
              <button onClick={() => setEditingRx(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div style={{ padding: '0.6rem 1rem', background: 'var(--color-bg-primary)', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' }}>
                <strong>Patient:</strong> {editingRx.patient_name} ({editingRx.mrn}) • <strong>Date:</strong> {editingRx.date}
              </div>

              <div className="form-group">
                <label className="form-label">Clinical Diagnosis *</label>
                <input
                  type="text"
                  className="form-control"
                  value={editingRx.diagnosis}
                  onChange={(e) => setEditingRx({ ...editingRx, diagnosis: e.target.value })}
                  required
                />
              </div>

              <div style={{ marginTop: '1.5rem', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label" style={{ margin: 0, fontWeight: 700 }}>Prescribed Medicines</label>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleAddDrugRow(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', border: '1px solid var(--color-border)' }}>
                  <Plus size={14} /> Add Medicine Row
                </button>
              </div>

              {editingRx.medicines.map((med, idx) => (
                <div key={idx} style={{ background: 'var(--color-bg-primary)', padding: '0.75rem', borderRadius: '8px', marginBottom: '0.75rem', display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr 1fr auto', gap: '0.5rem', alignItems: 'center' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Drug Name"
                    value={med.name}
                    onChange={(e) => handleDrugChange(idx, 'name', e.target.value, true)}
                    required
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Dosage"
                    value={med.dosage}
                    onChange={(e) => handleDrugChange(idx, 'dosage', e.target.value, true)}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Frequency"
                    value={med.frequency}
                    onChange={(e) => handleDrugChange(idx, 'frequency', e.target.value, true)}
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Duration"
                    value={med.duration}
                    onChange={(e) => handleDrugChange(idx, 'duration', e.target.value, true)}
                  />
                  {editingRx.medicines.length > 1 && (
                    <button type="button" onClick={() => handleRemoveDrugRow(idx, true)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}

              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label className="form-label">Doctor Special Instructions & Advice</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={editingRx.notes}
                  onChange={(e) => setEditingRx({ ...editingRx, notes: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setEditingRx(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ background: '#f59e0b', borderColor: '#f59e0b' }}>
                  <CheckCircle2 size={16} /> Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW PRESCRIPTION MODAL */}
      {viewingRx && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
        }}>
          <div className="card" style={{ maxWidth: '650px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Pill size={22} color="var(--color-accent-primary)" />
                <div>
                  <h3 style={{ margin: 0, fontWeight: 700 }}>Prescription Details</h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{viewingRx.rx_number} • {viewingRx.date}</div>
                </div>
              </div>
              <button onClick={() => setViewingRx(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.9rem' }}>
              <div style={{ padding: '0.75rem', background: 'var(--color-bg-primary)', borderRadius: '8px' }}>
                <div><strong>Patient:</strong> {viewingRx.patient_name} (MRN: {viewingRx.mrn})</div>
                <div><strong>Attending Doctor:</strong> {viewingRx.doctor_name}</div>
                <div><strong>Diagnosis:</strong> {viewingRx.diagnosis}</div>
              </div>

              <div>
                <strong style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Medications List</strong>
                <div style={{ marginTop: '0.5rem', border: '1px solid var(--color-border)', borderRadius: '8px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ background: 'var(--color-bg-primary)', textAlign: 'left' }}>
                        <th style={{ padding: '6px 10px' }}>Drug</th>
                        <th style={{ padding: '6px 10px' }}>Dosage</th>
                        <th style={{ padding: '6px 10px' }}>Frequency</th>
                        <th style={{ padding: '6px 10px' }}>Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewingRx.medicines.map((m, i) => (
                        <tr key={i} style={{ borderTop: '1px solid var(--color-border)' }}>
                          <td style={{ padding: '6px 10px', fontWeight: 600 }}>{m.name}</td>
                          <td style={{ padding: '6px 10px' }}>{m.dosage}</td>
                          <td style={{ padding: '6px 10px' }}>{m.frequency}</td>
                          <td style={{ padding: '6px 10px' }}>{m.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {viewingRx.notes && (
                <div>
                  <strong style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Doctor Advice</strong>
                  <div style={{ marginTop: '0.2rem' }}>{viewingRx.notes}</div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
              <button className="btn btn-ghost" onClick={() => setViewingRx(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { setViewingRx(null); handlePrintRx(viewingRx) }}>
                <Printer size={16} /> Print RX Slip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingRx && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
        }}>
          <div className="card" style={{ maxWidth: '440px', width: '100%', padding: '1.75rem', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(239,68,68,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: '#ef4444' }}>
              <AlertTriangle size={32} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem' }}>Delete Prescription?</h3>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
              Are you sure you want to delete prescription <strong>{deletingRx.rx_number}</strong> for <strong>{deletingRx.patient_name}</strong>?
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button className="btn btn-ghost" onClick={() => setDeletingRx(null)}>Cancel</button>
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
