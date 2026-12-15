import React from 'react'
import { Printer, Hospital, CheckCircle, AlertTriangle, ShieldCheck } from 'lucide-react'

export default function MasterPatientSlip({ visitData, billingSummary, onClose }) {
  if (!visitData) return null

  const {
    visit_number, patient_name, patient_mrn, patient_cnic, patient_phone,
    patient_age, patient_gender, doctor_name, doctor_designation,
    department_name, chief_complaint, diagnosis_notes, prescription_items,
    lab_tests, created_at, printed_by_name, printed_at
  } = visitData

  const handlePrint = () => {
    window.print()
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        overflowY: 'auto',
      }}
    >
      {/* Modal Box */}
      <div
        style={{
          background: '#ffffff',
          color: '#0f172a',
          width: '100%',
          maxWidth: '820px',
          borderRadius: '12px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Modal Top Actions (Hidden when printing) */}
        <div
          className="no-print"
          style={{
            padding: '12px 20px',
            background: '#0f172a',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Printer size={18} color="#3b82f6" /> Master Patient Visit Slip & Receipt
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={handlePrint}
              style={{
                padding: '6px 16px',
                background: '#3b82f6',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Printer size={15} /> Print Slip
            </button>
            <button
              onClick={onClose}
              style={{
                padding: '6px 14px',
                background: '#334155',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: '0.85rem',
              }}
            >
              Close
            </button>
          </div>
        </div>

        {/* Printable Content Section */}
        <div id="printable-slip" style={{ padding: '36px 40px', fontFamily: 'Arial, sans-serif' }}>
          {/* Hospital Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '3px solid #1e3a8a',
              paddingBottom: '16px',
              marginBottom: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 12,
                  background: '#1e3a8a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Hospital size={30} color="#ffffff" />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '1.6rem', color: '#1e3a8a', fontWeight: 800, letterSpacing: '0.5px' }}>
                  HMS SYSTEM
                </h1>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
                  TERTIARY CARE & SPECIALIST CLINICS — KARACHI
                </p>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#1e3a8a', textTransform: 'uppercase' }}>
                MASTER VISIT SLIP
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '2px 0' }}>
                {visit_number}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                Date: {new Date(created_at).toLocaleDateString()}
              </div>
            </div>
          </div>

          {/* Patient & Doctor Banner Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              background: '#f8fafc',
              padding: '16px 20px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              marginBottom: '20px',
              fontSize: '0.85rem',
            }}
          >
            {/* Patient Info */}
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                Patient Details
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>{patient_name}</div>
              <div style={{ marginTop: '4px', color: '#334155' }}>
                <strong>MRN:</strong> {patient_mrn} &nbsp;|&nbsp; <strong>CNIC:</strong> {patient_cnic || 'N/A'}
              </div>
              <div style={{ marginTop: '2px', color: '#334155' }}>
                <strong>Age/Gender:</strong> {patient_age} yrs / {patient_gender === 'M' ? 'Male' : 'Female'} &nbsp;|&nbsp; <strong>Phone:</strong> {patient_phone}
              </div>
            </div>

            {/* Doctor Info */}
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: '4px' }}>
                Attending Physician
              </div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#1e3a8a' }}>{doctor_name}</div>
              <div style={{ marginTop: '4px', color: '#334155' }}>
                <strong>Department:</strong> {department_name}
              </div>
              <div style={{ marginTop: '2px', color: '#334155' }}>
                <strong>Designation:</strong> {doctor_designation || 'Consultant Specialist'}
              </div>
            </div>
          </div>

          {/* Clinical Findings & Diagnosis */}
          {(chief_complaint || diagnosis_notes) && (
            <div style={{ marginBottom: '20px', padding: '14px 18px', background: '#eff6ff', borderRadius: '8px', borderLeft: '4px solid #3b82f6' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase', marginBottom: '4px' }}>
                Clinical Diagnosis & Clinical Findings
              </div>
              {chief_complaint && (
                <div style={{ fontSize: '0.85rem', color: '#1e293b', marginBottom: '4px' }}>
                  <strong>Chief Complaint:</strong> {chief_complaint}
                </div>
              )}
              {diagnosis_notes && (
                <div style={{ fontSize: '0.85rem', color: '#1e293b' }}>
                  <strong>Doctor's Notes:</strong> {diagnosis_notes}
                </div>
              )}
            </div>
          )}

          {/* Prescriptions Section */}
          {prescription_items && prescription_items.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.5px' }}>
                💊 Prescribed Medications
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
                    <th style={{ padding: '8px 10px', width: '30%' }}>Medicine Name</th>
                    <th style={{ padding: '8px 10px' }}>Dosage</th>
                    <th style={{ padding: '8px 10px' }}>Frequency</th>
                    <th style={{ padding: '8px 10px' }}>Duration</th>
                    <th style={{ padding: '8px 10px' }}>Instructions</th>
                  </tr>
                </thead>
                <tbody>
                  {prescription_items.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      <td style={{ padding: '8px 10px', fontWeight: 700 }}>{item.drug_name}</td>
                      <td style={{ padding: '8px 10px' }}>{item.dosage}</td>
                      <td style={{ padding: '8px 10px' }}>{item.frequency}</td>
                      <td style={{ padding: '8px 10px' }}>{item.duration_days} days</td>
                      <td style={{ padding: '8px 10px', color: '#475569' }}>{item.instructions || 'As directed'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Laboratory Test Results Section */}
          {lab_tests && lab_tests.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.5px' }}>
                🔬 Laboratory Investigations & Results
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
                    <th style={{ padding: '8px 10px', width: '35%' }}>Test Description</th>
                    <th style={{ padding: '8px 10px' }}>Observed Result</th>
                    <th style={{ padding: '8px 10px' }}>Reference Range</th>
                    <th style={{ padding: '8px 10px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lab_tests.map((item, idx) => {
                    const r = item.report
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '8px 10px', fontWeight: 700 }}>
                          {item.test_name} ({item.test_code})
                        </td>
                        <td style={{ padding: '8px 10px', fontWeight: r?.is_abnormal ? 800 : 600, color: r?.is_abnormal ? '#dc2626' : '#0f172a' }}>
                          {r ? `${r.value} ${r.unit}` : 'Pending'}
                        </td>
                        <td style={{ padding: '8px 10px', color: '#64748b' }}>
                          {r ? r.reference_range || 'Normal' : '-'}
                        </td>
                        <td style={{ padding: '8px 10px' }}>
                          {r?.is_abnormal ? (
                            <span style={{ color: '#dc2626', fontWeight: 800 }}>⚠️ ABNORMAL</span>
                          ) : (
                            <span style={{ color: '#16a34a', fontWeight: 700 }}>✓ Completed</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Billing Summary Section */}
          <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '2px dashed #cbd5e1', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
              <div>Printed By: <strong>{printed_by_name || 'Reception Staff'}</strong></div>
              <div>Timestamp: {new Date(printed_at || Date.now()).toLocaleString()}</div>
              <div style={{ marginTop: '8px', color: '#16a34a', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle size={14} /> Official Hospital Verified Record
              </div>
            </div>

            <div style={{ minWidth: '240px', background: '#f8fafc', padding: '12px 16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                Payment Summary
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                <span>Consultation Fee:</span>
                <span>PKR {billingSummary?.consultation_fee?.toFixed(2) || '0.00'}</span>
              </div>
              {billingSummary?.lab_fee_total > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                  <span>Lab Charges:</span>
                  <span>PKR {billingSummary?.lab_fee_total?.toFixed(2)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', fontWeight: 800, borderTop: '1px solid #cbd5e1', paddingTop: '6px', marginTop: '6px', color: '#1e3a8a' }}>
                <span>Total Collected:</span>
                <span>PKR {billingSummary?.grand_total?.toFixed(2) || '0.00'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Print Stylesheet */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-slip, #printable-slip * {
            visibility: visible;
          }
          #printable-slip {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  )
}
