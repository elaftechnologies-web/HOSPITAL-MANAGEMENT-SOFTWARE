import React, { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import { HeartPulse, Plus, Search, Filter, Baby, UserCheck, Calendar, Activity } from 'lucide-react'
import toast from 'react-hot-toast'

export default function MaternityDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [showDeliveryModal, setShowDeliveryModal] = useState(false)

  const [maternityCases, setMaternityCases] = useState([
    { id: 'mat-1', mother_name: 'Zainab Bibi', edd: '2026-08-25', gravida_para: 'G2 P1', admission_date: '2026-08-18 08:00 AM', status: 'IN_LABOR_ROOM', baby: null },
    { id: 'mat-2', mother_name: 'Samina Kausar', edd: '2026-08-18', gravida_para: 'G1 P0', delivery_type: 'C-Section', delivery_time: '2026-08-18 10:15 AM', status: 'DELIVERED', baby: { name: 'Baby of Samina', gender: 'F', weight: '3.1 kg', apgar: '9/10' } },
    { id: 'mat-3', mother_name: 'Noreen Fatima', edd: '2026-08-12', gravida_para: 'G3 P2', delivery_type: 'Normal SVD', delivery_time: '2026-08-17 06:45 PM', status: 'POST_DELIVERY_CARE', baby: { name: 'Baby Boy Noreen', gender: 'M', weight: '3.4 kg', apgar: '10/10' } },
  ])

  const filteredCases = maternityCases.filter(m =>
    m.mother_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.baby?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleRecordDelivery = (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const newCase = {
      id: `mat-${Date.now()}`,
      mother_name: fd.get('mother_name') || 'Maternity Patient',
      edd: fd.get('edd') || new Date().toISOString().split('T')[0],
      gravida_para: fd.get('gravida_para') || 'G1 P0',
      delivery_type: fd.get('delivery_type') || 'Normal SVD',
      delivery_time: 'Just now',
      status: 'DELIVERED',
      baby: {
        name: fd.get('baby_name') || 'Newborn Baby',
        gender: fd.get('gender') || 'M',
        weight: `${fd.get('weight') || 3.0} kg`,
        apgar: `${fd.get('apgar') || 9}/10`
      }
    }
    setMaternityCases([newCase, ...maternityCases])
    toast.success(`👶 Delivery Recorded! Newborn Patient Record automatically created & linked to ${newCase.mother_name}.`)
    setShowDeliveryModal(false)
  }

  return (
    <DashboardLayout title="Maternity & Labor Room Management">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #831843 0%, #be185d 50%, #db2777 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(219, 39, 119, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            👶 Obstetrics & Gynaecology • Labor Room Tracking
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Maternity Labor Room & Newborn Registry
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Mother delivery records, APGAR scoring, & automatic mother-child patient link creation.
          </p>
        </div>

        <button
          onClick={() => setShowDeliveryModal(true)}
          style={{
            background: '#ffffff', color: '#831843', border: 'none',
            borderRadius: '10px', padding: '0.7rem 1.4rem', fontWeight: 800,
            fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
            gap: '8px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
          }}
        >
          <Baby size={18} /> Record New Delivery
        </button>
      </div>

      {/* Search Input */}
      <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={18} style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search mother name or newborn..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '8px 12px 8px 38px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
          />
        </div>
      </div>

      {/* Cases Table */}
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
        {filteredCases.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            <Baby size={48} style={{ marginBottom: '12px', color: '#cbd5e1' }} />
            <h4>No maternity cases matching search</h4>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <th style={{ padding: '12px 16px' }}>Mother Name</th>
                <th style={{ padding: '12px 16px' }}>Gravida/Para</th>
                <th style={{ padding: '12px 16px' }}>EDD</th>
                <th style={{ padding: '12px 16px' }}>Delivery Mode</th>
                <th style={{ padding: '12px 16px' }}>Linked Newborn Record</th>
                <th style={{ padding: '12px 16px' }}>Birth Weight / APGAR</th>
                <th style={{ padding: '12px 16px' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredCases.map(m => (
                <tr key={m.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{m.mother_name}</td>
                  <td style={{ padding: '12px 16px', color: '#64748b', fontWeight: 600 }}>{m.gravida_para}</td>
                  <td style={{ padding: '12px 16px', color: '#475569' }}>{m.edd}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#db2777' }}>{m.delivery_type || 'In Labor'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    {m.baby ? (
                      <span style={{ background: '#fce7f3', color: '#be185d', padding: '3px 10px', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem' }}>
                        👶 {m.baby.name} ({m.baby.gender})
                      </span>
                    ) : '—'}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                    {m.baby ? `${m.baby.weight} • APGAR ${m.baby.apgar}` : '—'}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px', background: m.status === 'DELIVERED' ? '#d1fae5' : '#fce7f3', color: m.status === 'DELIVERED' ? '#065f46' : '#9d174d' }}>
                      {m.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* RECORD DELIVERY MODAL */}
      {showDeliveryModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '520px', padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#db2777', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Baby size={22} /> Record Labor Delivery & Newborn
            </h3>

            <form onSubmit={handleRecordDelivery}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Mother Name *</label>
                <input name="mother_name" placeholder="Mother Patient Name" className="form-control" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Gravida/Para</label>
                  <input name="gravida_para" defaultValue="G2 P1" className="form-control" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Delivery Type</label>
                  <select name="delivery_type" className="form-control">
                    <option value="Normal SVD">Normal SVD</option>
                    <option value="Elective C-Section">Elective C-Section</option>
                    <option value="Emergency C-Section">Emergency C-Section</option>
                    <option value="Assisted Vacuum">Assisted Vacuum</option>
                  </select>
                </div>
              </div>

              <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#9d174d', marginTop: '1rem', marginBottom: '0.5rem' }}>
                👶 Newborn Details (Auto-Creates Linked Patient Record)
              </h4>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Baby Name / Identifier</label>
                <input name="baby_name" defaultValue="Baby of Mother" className="form-control" required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Gender</label>
                  <select name="gender" className="form-control">
                    <option value="F">Female</option>
                    <option value="M">Male</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>Weight (kg)</label>
                  <input name="weight" type="number" step="0.1" defaultValue="3.2" className="form-control" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>APGAR (1-10)</label>
                  <input name="apgar" type="number" defaultValue="9" max="10" className="form-control" />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowDeliveryModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#db2777', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Save Delivery & Link Newborn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
