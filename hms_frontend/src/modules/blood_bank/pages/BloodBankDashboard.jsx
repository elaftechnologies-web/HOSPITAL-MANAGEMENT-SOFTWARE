import React, { useState, useEffect, useCallback } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import {
  Droplets, Plus, Search, Filter, AlertTriangle, CheckCircle2,
  UserCheck, Printer, ShieldAlert, HeartHandshake, FileText,
  Activity, Clock, RefreshCw, ChevronRight, X, Check, FlaskConical, AlertCircle
} from 'lucide-react'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'

export default function BloodBankDashboard() {
  const [activeTab, setActiveTab] = useState('inventory') // 'inventory' | 'donors' | 'requests' | 'issues'

  // Data states
  const [summary, setSummary] = useState(null)
  const [stockUnits, setStockUnits] = useState([])
  const [bags, setBags] = useState([])
  const [donors, setDonors] = useState([])
  const [requests, setRequests] = useState([])
  const [issues, setIssues] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(false)

  // Modals state
  const [showAddDonorModal, setShowAddDonorModal] = useState(false)
  const [showCollectBagModal, setShowCollectBagModal] = useState(false)
  const [showScreeningModal, setShowScreeningModal] = useState(false)
  const [showRaiseRequestModal, setShowRaiseRequestModal] = useState(false)
  const [showProcessModal, setShowProcessModal] = useState(false)

  // Selected item states
  const [selectedBagForScreening, setSelectedBagForScreening] = useState(null)
  const [selectedRequestForProcess, setSelectedRequestForProcess] = useState(null)
  const [selectedBagToIssue, setSelectedBagToIssue] = useState(null)

  // Donor form eligibility check state
  const [donorFormLastDate, setDonorFormLastDate] = useState('')

  // 1. Fetch Inventory Summary & Stock Grid
  const fetchSummary = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/blood-bank/bags/inventory-summary/')
      if (res.ok) {
        const data = await res.json()
        setSummary(data.summary)
        setStockUnits(data.stock_units || [])
      }
    } catch {
      toast.error('Error fetching inventory summary')
    }
  }, [])

  // 2. Fetch Blood Bags
  const fetchBags = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/blood-bank/bags/')
      if (res.ok) {
        const data = await res.json()
        setBags(data.results || data)
      }
    } catch {
      toast.error('Error fetching blood bags')
    }
  }, [])

  // 3. Fetch Donors
  const fetchDonors = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/blood-bank/donors/')
      if (res.ok) {
        const data = await res.json()
        setDonors(data.results || data)
      }
    } catch {
      toast.error('Error fetching donors log')
    }
  }, [])

  // 4. Fetch Issue Requests
  const fetchRequests = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/blood-bank/requests/')
      if (res.ok) {
        const data = await res.json()
        setRequests(data.results || data)
      }
    } catch {
      toast.error('Error fetching transfusion requests')
    }
  }, [])

  // 5. Fetch Issues History
  const fetchIssues = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/blood-bank/issues/')
      if (res.ok) {
        const data = await res.json()
        setIssues(data.results || data)
      }
    } catch {
      toast.error('Error fetching issues history')
    }
  }, [])

  // 6. Fetch Patients list for request dropdown
  const fetchPatients = useCallback(async () => {
    try {
      const res = await authFetch('/api/v1/patients/')
      if (res.ok) {
        const data = await res.json()
        setPatients(data.results || data)
      }
    } catch {
      // optional
    }
  }, [])

  const loadAllData = useCallback(async () => {
    setLoading(true)
    await Promise.all([
      fetchSummary(),
      fetchBags(),
      fetchDonors(),
      fetchRequests(),
      fetchIssues(),
      fetchPatients()
    ])
    setLoading(false)
  }, [fetchSummary, fetchBags, fetchDonors, fetchRequests, fetchIssues, fetchPatients])

  useEffect(() => {
    loadAllData()
  }, [loadAllData])

  // Helper: Print Blood Bank Issue / Donation Slip PDF
  const handlePrintIssueSlip = async (issueId) => {
    try {
      toast.loading('Generating Blood Bank Verification Slip PDF...', { id: 'bb_print' })
      const pdfUrl = issueId
        ? `/api/v1/reports/blood-bank/${issueId}/pdf/`
        : '/api/v1/reports/blood-bank/pdf/'

      const res = await authFetch(pdfUrl)
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('Blood Bank Slip PDF opened!', { id: 'bb_print' })
      } else {
        toast.error('Failed to generate Blood Bank Slip PDF', { id: 'bb_print' })
      }
    } catch {
      toast.error('Network error generating PDF', { id: 'bb_print' })
    }
  }

  // 1. ADD DONOR HANDLER
  const handleAddDonor = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      full_name: fd.get('full_name'),
      age: parseInt(fd.get('age')) || 25,
      gender: fd.get('gender') || 'Male',
      cnic: fd.get('cnic') || '',
      phone: fd.get('phone') || '',
      blood_group: fd.get('blood_group') || 'O+',
      hemoglobin_level: parseFloat(fd.get('hemoglobin_level')) || 13.5,
      last_donation_date: fd.get('last_donation_date') || null
    }

    try {
      const res = await authFetch('/api/v1/blood-bank/donors/', {
        method: 'POST',
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        toast.success(`🩸 Donor ${payload.full_name} registered successfully!`)
        setShowAddDonorModal(false)
        fetchDonors()
      } else {
        const err = await res.json()
        toast.error(err.detail || 'Failed to register donor')
      }
    } catch {
      toast.error('Network error registering donor')
    }
  }

  // 2. COLLECT BLOOD BAG HANDLER
  const handleCollectBag = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const donorId = fd.get('donor_id')
    const donorObj = donors.find(d => String(d.id) === String(donorId))

    const payload = {
      donor: donorId ? parseInt(donorId) : null,
      blood_group: donorObj ? donorObj.blood_group : (fd.get('blood_group') || 'O+'),
      component_type: fd.get('component_type') || 'PACKED_RED_CELLS',
      hiv_status: fd.get('hiv_status') || 'PENDING',
      hepatitis_b_status: fd.get('hepatitis_b_status') || 'PENDING',
      hepatitis_c_status: fd.get('hepatitis_c_status') || 'PENDING',
      syphilis_status: fd.get('syphilis_status') || 'PENDING'
    }

    try {
      const res = await authFetch('/api/v1/blood-bank/bags/', {
        method: 'POST',
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        const newBag = await res.json()
        toast.success(`🩸 Blood Unit ${newBag.bag_id} collected successfully!`)
        setShowCollectBagModal(false)
        fetchBags()
        fetchSummary()
      } else {
        toast.error('Failed to collect blood unit')
      }
    } catch {
      toast.error('Network error collecting blood unit')
    }
  }

  // 3. UPDATE SCREENING TEST RESULTS HANDLER
  const handleUpdateScreening = async (e) => {
    e.preventDefault()
    if (!selectedBagForScreening) return
    const fd = new FormData(e.target)
    const payload = {
      hiv_status: fd.get('hiv_status'),
      hepatitis_b_status: fd.get('hepatitis_b_status'),
      hepatitis_c_status: fd.get('hepatitis_c_status'),
      syphilis_status: fd.get('syphilis_status')
    }

    try {
      const res = await authFetch(`/api/v1/blood-bank/bags/${selectedBagForScreening.id}/update-screening/`, {
        method: 'POST',
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        const data = await res.json()
        toast.success(data.message || 'Screening test results updated!')
        setShowScreeningModal(false)
        setSelectedBagForScreening(null)
        fetchBags()
        fetchSummary()
      } else {
        toast.error('Failed to update screening results')
      }
    } catch {
      toast.error('Network error updating screening')
    }
  }

  // 4. RAISE TRANSFUSION REQUEST HANDLER
  const handleRaiseRequest = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const patientId = fd.get('patient_id')
    const patObj = patients.find(p => String(p.id) === String(patientId))

    const payload = {
      patient: parseInt(patientId),
      patient_blood_group: fd.get('patient_blood_group') || (patObj?.blood_group || 'O+'),
      ward_bed: fd.get('ward_bed') || '',
      referring_doctor_name: fd.get('referring_doctor_name') || '',
      diagnosis_reason: fd.get('diagnosis_reason') || 'Blood Transfusion Requirement',
      component_type_needed: fd.get('component_type_needed') || 'PACKED_RED_CELLS',
      quantity_needed: parseInt(fd.get('quantity_needed')) || 1,
      urgency_level: fd.get('urgency_level') || 'ROUTINE'
    }

    try {
      const res = await authFetch('/api/v1/blood-bank/requests/', {
        method: 'POST',
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        toast.success('🩸 Transfusion Request submitted successfully!')
        setShowRaiseRequestModal(false)
        fetchRequests()
      } else {
        toast.error('Failed to submit transfusion request')
      }
    } catch {
      toast.error('Network error submitting request')
    }
  }

  // 5. PROCESS ISSUE & CROSS-MATCH HANDLER
  const handleProcessIssue = async (e) => {
    e.preventDefault()
    if (!selectedRequestForProcess || !selectedBagToIssue) {
      toast.error('Please select an available Blood Bag for cross-matching')
      return
    }

    const fd = new FormData(e.target)
    const crossmatch_result = fd.get('crossmatch_result') || 'COMPATIBLE'

    try {
      const res = await authFetch(`/api/v1/blood-bank/requests/${selectedRequestForProcess.id}/process-issue/`, {
        method: 'POST',
        body: JSON.stringify({
          blood_bag_id: selectedBagToIssue.id,
          crossmatch_result: crossmatch_result
        })
      })

      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || 'Blood unit successfully issued!')
        setShowProcessModal(false)
        setSelectedRequestForProcess(null)
        setSelectedBagToIssue(null)
        fetchRequests()
        fetchBags()
        fetchSummary()
        fetchIssues()
      } else {
        toast.error(data.error || 'Failed to process blood issue')
      }
    } catch {
      toast.error('Network error processing blood issue')
    }
  }

  // Check donor eligibility based on date input
  const isDonorEligibleWarning = () => {
    if (!donorFormLastDate) return false
    const d = new Date(donorFormLastDate)
    const diffDays = Math.floor((new Date() - d) / (1000 * 60 * 60 * 24))
    return diffDays < 90
  }

  return (
    <DashboardLayout title="Blood Bank & Transfusion Management">
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #881337 0%, #be123c 50%, #e11d48 100%)',
        color: '#ffffff', borderRadius: '16px', padding: '1.5rem',
        marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', flexWrap: 'wrap', gap: '1rem',
        boxShadow: '0 8px 32px rgba(225, 29, 72, 0.3)'
      }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.9 }}>
            🩸 Central Blood Transfusion Service • Verified Database Persistence
          </div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0.2rem 0' }}>
            Blood Bank Inventory & Donor Registry
          </h1>
          <p style={{ fontSize: '0.88rem', opacity: 0.9, margin: 0 }}>
            Real-time blood stock monitoring, lab screening verification, and cross-matching requests.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowAddDonorModal(true)}
            style={{
              background: '#ffffff', color: '#881337', border: 'none',
              borderRadius: '10px', padding: '0.6rem 1.2rem', fontWeight: 800,
              fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
              gap: '6px', boxShadow: '0 4px 14px rgba(0,0,0,0.15)'
            }}
          >
            <UserCheck size={16} /> Register Donor
          </button>
          <button
            onClick={() => setShowCollectBagModal(true)}
            style={{
              background: '#ffe4e6', color: '#881337', border: 'none',
              borderRadius: '10px', padding: '0.6rem 1.2rem', fontWeight: 800,
              fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
              gap: '6px'
            }}
          >
            <Droplets size={16} /> Collect Unit
          </button>
          <button
            onClick={() => setShowRaiseRequestModal(true)}
            style={{
              background: '#0f172a', color: '#ffffff', border: 'none',
              borderRadius: '10px', padding: '0.6rem 1.2rem', fontWeight: 800,
              fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center',
              gap: '6px'
            }}
          >
            <Plus size={16} /> Raise Request
          </button>
        </div>
      </div>

      {/* Real-Time Stock Metrics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #fee2e2', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#ffe4e6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#be123c' }}>
            <Droplets size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#991b1b', textTransform: 'uppercase' }}>TOTAL AVAILABLE UNITS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#881337' }}>{summary?.total_available_units ?? 0} Bags</div>
          </div>
        </div>

        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #fef3c7', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d97706' }}>
            <AlertTriangle size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#92400e', textTransform: 'uppercase' }}>LOW STOCK GROUPS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#d97706' }}>{summary?.low_stock_groups ?? 0} Groups</div>
          </div>
        </div>

        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.1rem', border: '1px solid #e0f2fe', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7' }}>
            <Clock size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0369a1', textTransform: 'uppercase' }}>EXPIRING SOON (&lt;7d)</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0284c7' }}>{summary?.expiring_soon_units ?? 0} Units</div>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0.5rem' }}>
        {[
          { id: 'inventory', label: 'Available Stock & Bags', icon: Droplets, badge: bags.length },
          { id: 'donors', label: 'Registered Donors Log', icon: UserCheck, badge: donors.length },
          { id: 'requests', label: 'Transfusion Requests', icon: HeartHandshake, badge: requests.filter(r => r.status !== 'ISSUED').length },
          { id: 'issues', label: 'Issued Blood History', icon: FileText, badge: issues.length },
        ].map(tab => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.6rem 1.2rem', borderRadius: '8px', border: 'none',
                background: isActive ? '#be123c' : 'transparent',
                color: isActive ? '#ffffff' : '#475569',
                fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '6px', transition: 'all 0.15s'
              }}
            >
              <Icon size={16} /> {tab.label}
              <span style={{
                background: isActive ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                color: isActive ? '#ffffff' : '#475569',
                padding: '2px 7px', borderRadius: '10px', fontSize: '0.72rem', fontWeight: 800
              }}>
                {tab.badge}
              </span>
            </button>
          )
        })}
      </div>

      {/* 1. INVENTORY TAB */}
      {activeTab === 'inventory' && (
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.75rem' }}>
            Available Blood Group Stock Breakdown
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '0.85rem', marginBottom: '1.5rem' }}>
            {stockUnits.map(b => (
              <div
                key={b.group}
                style={{
                  background: '#ffffff', borderRadius: '12px', padding: '0.85rem',
                  border: `2px solid ${b.count <= 2 ? '#fecaca' : '#e2e8f0'}`,
                  textAlign: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                }}
              >
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#be123c' }}>{b.group}</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0f172a', margin: '2px 0' }}>{b.count}</div>
                <div style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', color: b.count <= 2 ? '#dc2626' : '#059669' }}>
                  {b.count <= 2 ? '⚠️ Low Stock' : 'Available'}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Blood Bag Units Inventory
            </h3>
            <button className="btn btn-secondary btn-sm" onClick={fetchBags} style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <RefreshCw size={13} /> Refresh List
            </button>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Bag ID</th>
                  <th style={{ padding: '10px 14px' }}>Group</th>
                  <th style={{ padding: '10px 14px' }}>Component Type</th>
                  <th style={{ padding: '10px 14px' }}>Donor</th>
                  <th style={{ padding: '10px 14px' }}>Collection Date</th>
                  <th style={{ padding: '10px 14px' }}>Expiry Date</th>
                  <th style={{ padding: '10px 14px' }}>Lab Screening Status</th>
                  <th style={{ padding: '10px 14px' }}>Status</th>
                  <th style={{ padding: '10px 14px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {bags.length === 0 ? (
                  <tr><td colSpan={9} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No blood bags collected yet. Click "Collect Unit" above.</td></tr>
                ) : bags.map(bag => (
                  <tr key={bag.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 800, color: '#0f172a', fontFamily: 'monospace' }}>{bag.bag_id}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ background: '#ffe4e6', color: '#be123c', padding: '3px 8px', borderRadius: '6px', fontWeight: 900, fontSize: '0.8rem' }}>
                        {bag.blood_group}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#334155' }}>{bag.component_type_display}</td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{bag.donor_name || 'Anonymous'}</td>
                    <td style={{ padding: '10px 14px', color: '#64748b', fontSize: '0.75rem' }}>{new Date(bag.collection_date).toLocaleDateString()}</td>
                    <td style={{ padding: '10px 14px', color: '#64748b', fontSize: '0.75rem', fontWeight: 700 }}>{bag.expiry_date}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontSize: '0.68rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ color: bag.hiv_status === 'NEGATIVE' ? '#16a34a' : bag.hiv_status === 'POSITIVE' ? '#dc2626' : '#d97706', fontWeight: 700 }}>
                          HIV: {bag.hiv_status}
                        </span>
                        <span style={{ color: bag.hepatitis_b_status === 'NEGATIVE' ? '#16a34a' : bag.hepatitis_b_status === 'POSITIVE' ? '#dc2626' : '#d97706', fontWeight: 700 }}>
                          HepB: {bag.hepatitis_b_status} | HepC: {bag.hepatitis_c_status}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        padding: '3px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '0.7rem',
                        background: bag.status === 'AVAILABLE' ? '#dcfce7' : bag.status === 'ISSUED' ? '#e0f2fe' : bag.status === 'DISCARDED' ? '#fee2e2' : '#fef3c7',
                        color: bag.status === 'AVAILABLE' ? '#166534' : bag.status === 'ISSUED' ? '#0369a1' : bag.status === 'DISCARDED' ? '#991b1b' : '#92400e'
                      }}>
                        {bag.status_display}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => { setSelectedBagForScreening(bag); setShowScreeningModal(true) }}
                      >
                        <FlaskConical size={12} /> Screening
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. DONORS TAB */}
      {activeTab === 'donors' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Registered Blood Donors Directory
            </h3>
            <button className="btn btn-sm" style={{ background: '#be123c', color: '#fff', fontWeight: 800 }} onClick={() => setShowAddDonorModal(true)}>
              <Plus size={14} /> Add New Donor
            </button>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Donor Name</th>
                  <th style={{ padding: '10px 14px' }}>Group</th>
                  <th style={{ padding: '10px 14px' }}>Age / Gender</th>
                  <th style={{ padding: '10px 14px' }}>CNIC</th>
                  <th style={{ padding: '10px 14px' }}>Phone</th>
                  <th style={{ padding: '10px 14px' }}>Hb Level</th>
                  <th style={{ padding: '10px 14px' }}>Last Donation</th>
                  <th style={{ padding: '10px 14px' }}>Total Units</th>
                  <th style={{ padding: '10px 14px' }}>Eligibility</th>
                </tr>
              </thead>
              <tbody>
                {donors.length === 0 ? (
                  <tr><td colSpan={9} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No registered donors found.</td></tr>
                ) : donors.map(d => (
                  <tr key={d.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 800, color: '#0f172a' }}>{d.full_name}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ background: '#ffe4e6', color: '#be123c', padding: '3px 8px', borderRadius: '6px', fontWeight: 900, fontSize: '0.8rem' }}>
                        {d.blood_group}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{d.age} Y / {d.gender}</td>
                    <td style={{ padding: '10px 14px', color: '#64748b', fontFamily: 'monospace' }}>{d.cnic || 'N/A'}</td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{d.phone}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a' }}>{d.hemoglobin_level} g/dL</td>
                    <td style={{ padding: '10px 14px', color: '#64748b' }}>{d.last_donation_date || 'First Time'}</td>
                    <td style={{ padding: '10px 14px', fontWeight: 800, color: '#059669' }}>{d.total_units_donated} Unit(s)</td>
                    <td style={{ padding: '10px 14px' }}>
                      {d.is_eligible_to_donate ? (
                        <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '0.68rem' }}>
                          ✓ Eligible
                        </span>
                      ) : (
                        <span style={{ background: '#fee2e2', color: '#991b1b', padding: '2px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '0.68rem' }}>
                          ⚠️ Deferred (&lt;90d)
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. REQUESTS TAB */}
      {activeTab === 'requests' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Incoming Transfusion Requests
            </h3>
            <button className="btn btn-sm" style={{ background: '#0f172a', color: '#fff', fontWeight: 800 }} onClick={() => setShowRaiseRequestModal(true)}>
              <Plus size={14} /> Raise Transfusion Request
            </button>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Req ID</th>
                  <th style={{ padding: '10px 14px' }}>Patient Name & MRN</th>
                  <th style={{ padding: '10px 14px' }}>Group Needed</th>
                  <th style={{ padding: '10px 14px' }}>Ward / Bed</th>
                  <th style={{ padding: '10px 14px' }}>Doctor</th>
                  <th style={{ padding: '10px 14px' }}>Diagnosis / Reason</th>
                  <th style={{ padding: '10px 14px' }}>Urgency</th>
                  <th style={{ padding: '10px 14px' }}>Status</th>
                  <th style={{ padding: '10px 14px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                  <tr><td colSpan={9} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No pending transfusion requests.</td></tr>
                ) : requests.map(req => (
                  <tr key={req.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 800, color: '#0f172a' }}>#{req.id}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{req.patient_name}</div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{req.patient_mrn} ({req.patient_age}Y/{req.patient_gender})</div>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ background: '#ffe4e6', color: '#be123c', padding: '3px 8px', borderRadius: '6px', fontWeight: 900, fontSize: '0.8rem' }}>
                        {req.patient_blood_group}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{req.ward_bed || 'General Ward'}</td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{req.referring_doctor_name || 'Attending Physician'}</td>
                    <td style={{ padding: '10px 14px', color: '#64748b', maxWidth: '180px' }}>{req.diagnosis_reason}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        padding: '2px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '0.68rem',
                        background: req.urgency_level === 'EMERGENCY' ? '#fee2e2' : '#f1f5f9',
                        color: req.urgency_level === 'EMERGENCY' ? '#dc2626' : '#475569'
                      }}>
                        {req.urgency_level_display}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        padding: '3px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '0.7rem',
                        background: req.status === 'ISSUED' ? '#dcfce7' : req.status === 'CROSS_MATCHING' ? '#fef3c7' : '#e0f2fe',
                        color: req.status === 'ISSUED' ? '#166534' : req.status === 'CROSS_MATCHING' ? '#92400e' : '#0369a1'
                      }}>
                        {req.status_display}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      {req.status !== 'ISSUED' && (
                        <button
                          className="btn btn-sm"
                          style={{ background: '#be123c', color: '#ffffff', padding: '0.25rem 0.6rem', fontSize: '0.72rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}
                          onClick={() => { setSelectedRequestForProcess(req); setShowProcessModal(true) }}
                        >
                          <Activity size={13} /> Process Issue
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ISSUES HISTORY TAB */}
      {activeTab === 'issues' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Completed Transfusion Issues History
            </h3>
            <button className="btn btn-secondary btn-sm" onClick={() => handlePrintIssueSlip(null)} style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Printer size={13} /> Print Latest Issue Slip
            </button>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px 14px' }}>Issue ID</th>
                  <th style={{ padding: '10px 14px' }}>Patient Name & MRN</th>
                  <th style={{ padding: '10px 14px' }}>Issued Bag ID</th>
                  <th style={{ padding: '10px 14px' }}>Group</th>
                  <th style={{ padding: '10px 14px' }}>Donor Traceability</th>
                  <th style={{ padding: '10px 14px' }}>Cross-Match Result</th>
                  <th style={{ padding: '10px 14px' }}>Issued Date / Time</th>
                  <th style={{ padding: '10px 14px' }}>Issued By</th>
                  <th style={{ padding: '10px 14px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {issues.length === 0 ? (
                  <tr><td colSpan={9} style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No completed blood issues recorded yet.</td></tr>
                ) : issues.map(iss => (
                  <tr key={iss.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 800, color: '#0f172a' }}>#{iss.id}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{iss.issue_request_detail?.patient_name}</div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{iss.issue_request_detail?.patient_mrn}</div>
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 800, color: '#be123c', fontFamily: 'monospace' }}>
                      {iss.blood_bag_detail?.bag_id}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ background: '#ffe4e6', color: '#be123c', padding: '3px 8px', borderRadius: '6px', fontWeight: 900, fontSize: '0.8rem' }}>
                        {iss.blood_bag_detail?.blood_group}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>
                      {iss.blood_bag_detail?.donor_name || 'Anonymous Donor'}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '0.68rem' }}>
                        ✓ {iss.crossmatch_result}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#64748b', fontSize: '0.75rem' }}>
                      {new Date(iss.issued_datetime).toLocaleString()}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#475569' }}>{iss.issued_by_name}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => handlePrintIssueSlip(iss.id)}
                      >
                        <Printer size={12} /> Print Slip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: REGISTER DONOR MODAL */}
      {showAddDonorModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '540px', padding: '1.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, color: '#be123c', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <UserCheck size={22} /> Register Blood Donor
              </h3>
              <button style={{ border: 'none', background: 'none', cursor: 'pointer' }} onClick={() => setShowAddDonorModal(false)}><X size={20} /></button>
            </div>

            <form onSubmit={handleAddDonor}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Full Name *</label>
                  <input name="full_name" placeholder="e.g. Tariq Mehmood" className="form-control" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Age (Years) *</label>
                  <input type="number" name="age" defaultValue={30} className="form-control" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Gender *</label>
                  <select name="gender" className="form-control">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>CNIC Number</label>
                  <input name="cnic" placeholder="35202-1234567-1" className="form-control" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Phone Contact *</label>
                  <input name="phone" defaultValue="+923001234567" className="form-control" required />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Blood Group *</label>
                  <select name="blood_group" className="form-control">
                    {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Hemoglobin Level (g/dL)</label>
                  <input type="number" step="0.1" name="hemoglobin_level" defaultValue={14.0} className="form-control" />
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Last Donation Date</label>
                  <input
                    type="date"
                    name="last_donation_date"
                    className="form-control"
                    onChange={e => setDonorFormLastDate(e.target.value)}
                  />
                </div>
              </div>

              {/* Eligibility Warning Alert */}
              {isDonorEligibleWarning() && (
                <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px', color: '#991b1b', fontSize: '0.78rem', fontWeight: 700 }}>
                  <ShieldAlert size={18} /> WARNING: Donor last donated less than 90 days ago. Standard medical guidelines recommend waiting 90 days between blood donations!
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddDonorModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#be123c', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Save & Register Donor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: COLLECT BLOOD BAG MODAL */}
      {showCollectBagModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '520px', padding: '1.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, color: '#be123c', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Droplets size={22} /> Collect Blood Unit (Bag)
              </h3>
              <button style={{ border: 'none', background: 'none', cursor: 'pointer' }} onClick={() => setShowCollectBagModal(false)}><X size={20} /></button>
            </div>

            <form onSubmit={handleCollectBag}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Select Registered Donor *</label>
                  <select name="donor_id" className="form-control" required>
                    <option value="">-- Choose Registered Donor --</option>
                    {donors.map(d => (
                      <option key={d.id} value={d.id}>{d.full_name} ({d.blood_group}) - {d.phone}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Component Type *</label>
                  <select name="component_type" className="form-control">
                    <option value="PACKED_RED_CELLS">Packed Red Blood Cells (PRBC - 42 days shelf life)</option>
                    <option value="WHOLE_BLOOD">Whole Blood (35 days shelf life)</option>
                    <option value="FRESH_FROZEN_PLASMA">Fresh Frozen Plasma (FFP - 365 days shelf life)</option>
                    <option value="PLATELETS">Platelets Concentration (5 days shelf life)</option>
                  </select>
                </div>

                <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.4rem' }}>Initial Screening Lab Test Statuses:</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    {['hiv_status', 'hepatitis_b_status', 'hepatitis_c_status', 'syphilis_status'].map(field => (
                      <div key={field}>
                        <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>{field.replace('_status', '')}</label>
                        <select name={field} className="form-control" style={{ fontSize: '0.75rem', height: '30px' }}>
                          <option value="PENDING">PENDING</option>
                          <option value="NEGATIVE">NEGATIVE (Passed)</option>
                          <option value="POSITIVE">POSITIVE (Infected)</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowCollectBagModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#be123c', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Collect Unit & Add Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: LAB SCREENING RESULT ENTRY MODAL */}
      {showScreeningModal && selectedBagForScreening && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '480px', padding: '1.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, color: '#be123c', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FlaskConical size={22} /> Lab Screening Test Entry
              </h3>
              <button style={{ border: 'none', background: 'none', cursor: 'pointer' }} onClick={() => setShowScreeningModal(false)}><X size={20} /></button>
            </div>

            <div style={{ background: '#eff6ff', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', border: '1px solid #bfdbfe', fontSize: '0.8rem' }}>
              <div><strong>Bag ID:</strong> {selectedBagForScreening.bag_id}</div>
              <div><strong>Blood Group:</strong> {selectedBagForScreening.blood_group} ({selectedBagForScreening.component_type_display})</div>
            </div>

            <form onSubmit={handleUpdateScreening}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
                {[
                  { key: 'hiv_status', label: 'HIV Screening Test' },
                  { key: 'hepatitis_b_status', label: 'Hepatitis B (HBsAg)' },
                  { key: 'hepatitis_c_status', label: 'Hepatitis C (Anti-HCV)' },
                  { key: 'syphilis_status', label: 'Syphilis (VDRL / RPR)' },
                ].map(item => (
                  <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>{item.label}:</label>
                    <select name={item.key} defaultValue={selectedBagForScreening[item.key]} className="form-control" style={{ width: '180px' }}>
                      <option value="PENDING">PENDING</option>
                      <option value="NEGATIVE">NEGATIVE (Passed)</option>
                      <option value="POSITIVE">POSITIVE (Infected)</option>
                    </select>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowScreeningModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#be123c', color: '#fff', fontWeight: 800 }}>
                  <Check size={16} /> Save Lab Results
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: RAISE TRANSFUSION REQUEST MODAL */}
      {showRaiseRequestModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '540px', padding: '1.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, color: '#0f172a', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HeartHandshake size={22} color="#be123c" /> Raise Transfusion Request
              </h3>
              <button style={{ border: 'none', background: 'none', cursor: 'pointer' }} onClick={() => setShowRaiseRequestModal(false)}><X size={20} /></button>
            </div>

            <form onSubmit={handleRaiseRequest}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Select Admitted Patient *</label>
                  <select name="patient_id" className="form-control" required>
                    <option value="">-- Choose Patient --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.full_name || `${p.first_name} ${p.last_name}`} (MRN: {p.mrn}) - Group: {p.blood_group || 'O+'}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Patient Blood Group *</label>
                  <select name="patient_blood_group" className="form-control">
                    {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Ward / Bed Location</label>
                  <input name="ward_bed" placeholder="e.g. Ward A / Bed 104" className="form-control" />
                </div>

                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Referring Doctor Name</label>
                  <input name="referring_doctor_name" defaultValue="Dr. Sarah Khan (Consultant Hematologist)" className="form-control" />
                </div>

                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Diagnosis / Reason for Transfusion *</label>
                  <textarea name="diagnosis_reason" defaultValue="Severe blood loss / acute anemia requiring immediate red cell transfusion" className="form-control" rows={2} required />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Component Needed</label>
                  <select name="component_type_needed" className="form-control">
                    <option value="PACKED_RED_CELLS">Packed Red Blood Cells (PRBC)</option>
                    <option value="WHOLE_BLOOD">Whole Blood</option>
                    <option value="FRESH_FROZEN_PLASMA">Fresh Frozen Plasma (FFP)</option>
                    <option value="PLATELETS">Platelets</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>Urgency Level</label>
                  <select name="urgency_level" className="form-control">
                    <option value="ROUTINE">Routine Transfusion</option>
                    <option value="EMERGENCY">🚨 Emergency Transfusion</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowRaiseRequestModal(false)}>Cancel</button>
                <button type="submit" className="btn" style={{ background: '#0f172a', color: '#fff', fontWeight: 800 }}>
                  <Plus size={16} /> Submit Transfusion Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: PROCESS REQUEST & CROSS-MATCH MODAL (BLOOD BANK STAFF WORKFLOW) */}
      {showProcessModal && selectedRequestForProcess && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '640px', padding: '1.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, color: '#be123c', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={22} /> Process Cross-Match & Issue Blood Unit
              </h3>
              <button style={{ border: 'none', background: 'none', cursor: 'pointer' }} onClick={() => setShowProcessModal(false)}><X size={20} /></button>
            </div>

            <div style={{ background: '#eff6ff', padding: '0.85rem', borderRadius: '10px', marginBottom: '1rem', border: '1px solid #bfdbfe', fontSize: '0.82rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div><strong>Patient:</strong> {selectedRequestForProcess.patient_name} ({selectedRequestForProcess.patient_mrn})</div>
                <div><strong>Required Group:</strong> <span style={{ color: '#be123c', fontWeight: 900 }}>{selectedRequestForProcess.patient_blood_group}</span></div>
                <div><strong>Ward/Bed:</strong> {selectedRequestForProcess.ward_bed || 'General Ward'}</div>
                <div><strong>Urgency:</strong> {selectedRequestForProcess.urgency_level_display}</div>
              </div>
            </div>

            <form onSubmit={handleProcessIssue}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.4rem', color: '#0f172a' }}>
                  1. Select Available Matching Blood Bag from Stock:
                </label>

                <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.5rem' }}>
                  {bags.filter(b => b.status === 'AVAILABLE' && b.blood_group === selectedRequestForProcess.patient_blood_group).length === 0 ? (
                    <div style={{ padding: '1rem', textAlign: 'center', color: '#dc2626', fontWeight: 700, fontSize: '0.8rem' }}>
                      ⚠️ No Available {selectedRequestForProcess.patient_blood_group} Blood Bags in stock right now!
                    </div>
                  ) : bags.filter(b => b.status === 'AVAILABLE' && b.blood_group === selectedRequestForProcess.patient_blood_group).map(bag => (
                    <div
                      key={bag.id}
                      onClick={() => setSelectedBagToIssue(bag)}
                      style={{
                        padding: '0.6rem 0.85rem', borderRadius: '8px', marginBottom: '0.35rem',
                        border: selectedBagToIssue?.id === bag.id ? '2px solid #be123c' : '1px solid #e2e8f0',
                        background: selectedBagToIssue?.id === bag.id ? '#ffe4e6' : '#ffffff',
                        cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.85rem' }}>{bag.bag_id}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          Donor: {bag.donor_name || 'Anonymous'} | Exp: {bag.expiry_date}
                        </div>
                      </div>
                      <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 800 }}>
                        {bag.component_type_display}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: '0.4rem', color: '#0f172a' }}>
                  2. Cross-Match Result Verification:
                </label>
                <select name="crossmatch_result" className="form-control" defaultValue="COMPATIBLE">
                  <option value="COMPATIBLE">✓ COMPATIBLE & CROSSMATCHED OK</option>
                  <option value="INCOMPATIBLE">⚠️ INCOMPATIBLE (Unsafe for transfusion)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowProcessModal(false)}>Cancel</button>
                <button
                  type="submit"
                  className="btn"
                  disabled={!selectedBagToIssue}
                  style={{ background: '#be123c', color: '#fff', fontWeight: 800, opacity: selectedBagToIssue ? 1 : 0.6 }}
                >
                  <CheckCircle2 size={16} /> Complete Transfusion Issue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
