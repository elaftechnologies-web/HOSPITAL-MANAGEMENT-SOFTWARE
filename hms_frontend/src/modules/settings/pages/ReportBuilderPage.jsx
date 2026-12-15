import React, { useState, useEffect, useCallback } from 'react'
import { useSelector } from 'react-redux'
import { selectAccessToken, selectUserRole } from '../../../modules/auth/store/authSlice'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'
import { APP_NAME } from '../../../config/appConfig'
import { QRCodeSVG } from 'qrcode.react'
import {
  FileSpreadsheet, ShieldAlert, Sparkles, Save, Upload, RotateCcw,
  CheckCircle2, AlertCircle, Eye, Download, Layers, Palette, Layout,
  QrCode, Barcode, Type, ArrowUp, ArrowDown, Settings2, Sliders, History,
  FileText, Check, Lock, RefreshCw, Printer, ExternalLink, Image as ImageIcon, Trash2, X
} from 'lucide-react'

const REPORT_TYPES = [
  { id: 'LAB_REPORT', name: 'Lab / Blood Test Report', icon: '🧪', desc: 'Diagnostic test results & Reference ranges' },
  { id: 'BLOOD_BANK_REPORT', name: 'Blood Bank Report', icon: '🩸', desc: 'Blood issue, crossmatch & donor slips' },
  { id: 'RADIOLOGY_REPORT', name: 'Radiology Report', icon: '🩻', desc: 'X-Ray, CT, MRI imaging findings' },
  { id: 'DISCHARGE_SUMMARY', name: 'Discharge Summary', icon: '🏥', desc: 'Inpatient discharge notes & medications' },
  { id: 'INVOICE', name: 'Billing Invoice / Receipt', icon: '🧾', desc: 'Patient billing breakdown & payment details' },
  { id: 'PHARMACY_SALE_RECEIPT', name: 'Pharmacy POS Sale Receipt', icon: '💊', desc: 'POS counter sale receipt & medicine items' },
  { id: 'PRESCRIPTION', name: 'Prescription Slip', icon: '📝', desc: 'OPD Rx medication & care instructions' },
  { id: 'PATIENT_SLIP', name: 'Patient Final Slip (OPD)', icon: '🎫', desc: 'Token registration & OPD queue slip' },
  { id: 'STAFF_ID_CARD', name: 'Staff Official ID Card', icon: '🪪', desc: 'QR-verified employee badge' },
]

export default function ReportBuilderPage() {
  const currentRole = useSelector(selectUserRole)

  const [selectedType, setSelectedType] = useState('LAB_REPORT')
  const [template, setTemplate] = useState(null)
  const [layoutConfig, setLayoutConfig] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [activeTab, setActiveTab] = useState('header') // 'header' | 'barcode' | 'fields' | 'footer' | 'styling' | 'history'

  const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(currentRole)

  // Fetch Template for selected report type
  const fetchTemplate = useCallback(async (reportType) => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const res = await authFetch(`/api/v1/reports/templates/${reportType}/`)
      if (res.ok) {
        const data = await res.json()
        setTemplate(data)
        setLayoutConfig(data.draft_config || data.layout_config)
      } else {
        const errData = await res.json().catch(() => ({}))
        if (res.status === 403) {
          toast.error('Unauthorized access to report template configuration')
        } else {
          toast.error(errData.error || errData.detail || 'Failed to load template layout configuration')
        }
      }
    } catch {
      toast.error('Network error loading template')
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    if (isAdmin) {
      fetchTemplate(selectedType)
    }
  }, [selectedType, fetchTemplate, isAdmin])

  // Restrict access to Super Admin & Admin only
  if (!isAdmin) {
    return (
      <DashboardLayout title="Access Restricted">
        <div style={{ padding: '4rem 1rem', textAlign: 'center', maxWidth: '500px', margin: '0 auto' }}>
          <ShieldAlert size={64} color="#ef4444" style={{ marginBottom: '1rem' }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>Super Admin Restricted Feature</h2>
          <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.5 }}>
            Only primary <strong>Super Admin / Admin</strong> accounts have authorization to use the Report Format Builder & Print Layout Designer.
          </p>
        </div>
      </DashboardLayout>
    )
  }

  // Logo Upload Handler
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds 5MB limit. Please upload a smaller image.')
      return
    }

    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml']
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid image format. Supported formats: PNG, JPG, JPEG, SVG.')
      return
    }

    setUploadingLogo(true)
    const toastId = toast.loading('Uploading hospital logo image...')
    try {
      const formData = new FormData()
      formData.append('logo', file)

      const res = await authFetch('/api/v1/reports/templates/upload-logo/', {
        method: 'POST',
        body: formData
      })

      const data = await res.json()
      if (res.ok && data.logo_url) {
        updateSection('header', 'logo_url', data.logo_url)
        toast.success('Hospital logo uploaded successfully!', { id: toastId })
      } else {
        toast.error(data.error || 'Failed to upload logo image', { id: toastId })
      }
    } catch (err) {
      toast.error('Network error uploading logo file', { id: toastId })
    } finally {
      setUploadingLogo(false)
    }
  }

  // Update Section Handler
  const updateSection = (section, key, value) => {
    setLayoutConfig(prev => {
      if (!prev) return prev
      return {
        ...prev,
        [section]: {
          ...(prev[section] || {}),
          [key]: value
        }
      }
    })
  }

  // Fields Handler
  const updateField = (index, key, value) => {
    setLayoutConfig(prev => {
      if (!prev) return prev
      const fields = [...(prev.fields || [])]
      fields[index] = { ...fields[index], [key]: value }
      return { ...prev, fields }
    })
  }

  const moveField = (index, direction) => {
    setLayoutConfig(prev => {
      if (!prev) return prev
      const fields = [...(prev.fields || [])]
      const targetIndex = index + direction
      if (targetIndex < 0 || targetIndex >= fields.length) return prev
      const temp = fields[index]
      fields[index] = fields[targetIndex]
      fields[targetIndex] = temp
      // Update order numbers
      fields.forEach((f, i) => f.order = i + 1)
      return { ...prev, fields }
    })
  }

  // Save Draft
  const handleSaveDraft = async () => {
    if (!layoutConfig) return
    setSaving(true)
    try {
      const res = await authFetch(`/api/v1/reports/templates/${selectedType}/save-draft/`, {
        method: 'POST',
        body: JSON.stringify({ draft_config: layoutConfig })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Draft configuration saved successfully!')
        setTemplate(data.template)
      } else {
        toast.error(data.error || 'Failed to save draft')
      }
    } catch {
      toast.error('Network error saving draft')
    } finally {
      setSaving(false)
    }
  }

  // Publish
  const handlePublish = async () => {
    if (!layoutConfig) return
    if (!confirm(`Publish version ${template?.version ? template.version + 1 : 2} to all hospital departments system-wide?`)) return
    setPublishing(true)
    try {
      const res = await authFetch(`/api/v1/reports/templates/${selectedType}/publish/`, {
        method: 'POST',
        body: JSON.stringify({ notes: `Published via Super Admin Builder` })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || 'Published successfully!')
        setTemplate(data.template)
        setLayoutConfig(data.template.layout_config)
      } else {
        toast.error(data.error || 'Failed to publish format')
      }
    } catch {
      toast.error('Network error publishing format')
    } finally {
      setPublishing(false)
    }
  }

  // Reset Default
  const handleResetDefault = async () => {
    if (!confirm(`Reset ${template?.name} back to factory default design?`)) return
    try {
      const res = await authFetch(`/api/v1/reports/templates/${selectedType}/reset-default/`, {
        method: 'POST'
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Reset to system default template!')
        setTemplate(data.template)
        setLayoutConfig(data.template.layout_config)
      } else {
        toast.error(data.error || 'Failed to reset template')
      }
    } catch {
      toast.error('Network error resetting template')
    }
  }

  // Revert Version
  const handleRevertVersion = async (vNum) => {
    if (!confirm(`Revert layout to historical Version ${vNum}?`)) return
    try {
      const res = await authFetch(`/api/v1/reports/templates/${selectedType}/revert/`, {
        method: 'POST',
        body: JSON.stringify({ version_number: vNum })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(`Reverted to Version ${vNum}`)
        setTemplate(data.template)
        setLayoutConfig(data.template.layout_config)
      } else {
        toast.error(data.error || 'Failed to revert version')
      }
    } catch {
      toast.error('Network error reverting version')
    }
  }

  // Preview Test PDF Download
  const handleDownloadTestPDF = async () => {
    try {
      toast.loading('Generating PDF binary preview...', { id: 'pdf_gen' })
      const res = await authFetch(`/api/v1/reports/templates/${selectedType}/preview-pdf/`, {
        method: 'POST',
        body: JSON.stringify({ layout_config: layoutConfig })
      })
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('PDF preview generated!', { id: 'pdf_gen' })
      } else {
        toast.error('Could not render test PDF', { id: 'pdf_gen' })
      }
    } catch {
      toast.error('Error fetching test PDF', { id: 'pdf_gen' })
    }
  }

  const headerCfg = layoutConfig?.header || {}
  const barcodeCfg = layoutConfig?.barcode || {}
  const footerCfg = layoutConfig?.footer || {}
  const stylingCfg = layoutConfig?.styling || {}
  const fieldsCfg = layoutConfig?.fields || []

  return (
    <DashboardLayout title="Report Format Builder">
      <div style={{ padding: '1.5rem', maxWidth: '1600px', margin: '0 auto' }}>
        
        {/* TOP BAR */}
        <div style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
          gap: '1rem', background: 'var(--color-bg-surface, #ffffff)', padding: '1.25rem 1.5rem',
          borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: '1.5rem'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <span style={{
                background: '#eff6ff', color: '#1e40af', padding: '0.2rem 0.6rem',
                borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase'
              }}>
                Super Admin Tool
              </span>
              {template && (
                <span style={{
                  background: template.status === 'published' ? '#dcfce7' : '#fef3c7',
                  color: template.status === 'published' ? '#166534' : '#92400e',
                  padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700
                }}>
                  {template.status === 'published' ? `Live v${template.version}` : `Draft (Live: v${template.version})`}
                </span>
              )}
            </div>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--color-text-primary, #0f172a)', margin: 0 }}>
              Report Format Builder & Layout Designer
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={handleResetDefault}
              title="Reset to factory default"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <RotateCcw size={15} /> Reset Default
            </button>

            <button
              className="btn btn-secondary btn-sm"
              onClick={handleDownloadTestPDF}
              title="Open Printable Vector PDF"
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Printer size={15} /> Export Test PDF
            </button>

            <button
              className="btn btn-primary btn-sm"
              onClick={handleSaveDraft}
              disabled={saving}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#3b82f6', borderColor: '#3b82f6' }}
            >
              <Save size={15} /> {saving ? 'Saving Draft...' : 'Save Draft'}
            </button>

            <button
              className="btn btn-primary btn-sm"
              onClick={handlePublish}
              disabled={publishing}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#16a34a', borderColor: '#16a34a' }}
            >
              <Sparkles size={15} /> {publishing ? 'Publishing...' : 'Publish System-Wide'}
            </button>
          </div>
        </div>

        {/* REPORT TYPE SELECTOR PILLS */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.75rem',
          marginBottom: '1.5rem'
        }}>
          {REPORT_TYPES.map(rt => {
            const active = selectedType === rt.id
            return (
              <button
                key={rt.id}
                onClick={() => setSelectedType(rt.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.85rem 1rem',
                  borderRadius: '10px', textAlign: 'left', cursor: 'pointer', transition: 'all 0.2s',
                  background: active ? '#1e40af' : 'var(--color-bg-surface, #ffffff)',
                  color: active ? '#ffffff' : 'var(--color-text-primary, #0f172a)',
                  border: active ? '1.5px solid #1e40af' : '1px solid var(--color-border, #e2e8f0)',
                  boxShadow: active ? '0 4px 12px rgba(30, 64, 175, 0.25)' : 'none'
                }}
              >
                <span style={{ fontSize: '1.4rem' }}>{rt.icon}</span>
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {rt.name}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: active ? 'rgba(255,255,255,0.8)' : '#64748b', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {rt.desc}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* BUILDER SPLIT SCREEN */}
        {loading ? (
          <div style={{ padding: '4rem', textAlign: 'center', background: '#fff', borderRadius: '12px' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }} />
            <p className="text-muted">Loading template configuration...</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '480px 1fr', gap: '1.5rem', alignItems: 'start' }}>
            
            {/* LEFT DRAWER: CONTROLS PANEL */}
            <div style={{
              background: 'var(--color-bg-surface, #ffffff)', borderRadius: '12px',
              border: '1px solid var(--color-border, #e2e8f0)', boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
              overflow: 'hidden'
            }}>
              
              {/* TAB NAVIGATION */}
              <div style={{
                display: 'flex', borderBottom: '1px solid #e2e8f0', background: '#f8fafc',
                overflowX: 'auto', padding: '0.25rem'
              }}>
                {[
                  { id: 'header', label: 'Header & Logo', icon: Layout },
                  { id: 'barcode', label: 'Barcode/QR', icon: QrCode },
                  { id: 'fields', label: 'Body Fields', icon: Layers },
                  { id: 'footer', label: 'Footer & Sigs', icon: FileText },
                  { id: 'styling', label: 'Colors & Font', icon: Palette },
                  { id: 'history', label: 'Versions', icon: History },
                ].map(t => {
                  const Icon = t.icon
                  const active = activeTab === t.id
                  return (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab(t.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 0.85rem',
                        fontSize: '0.78rem', fontWeight: active ? 700 : 500, borderRadius: '6px',
                        border: 'none', background: active ? '#ffffff' : 'transparent',
                        color: active ? '#1e40af' : '#64748b', cursor: 'pointer',
                        boxShadow: active ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <Icon size={14} /> {t.label}
                    </button>
                  )
                })}
              </div>

              {/* TAB CONTENTS */}
              <div style={{ padding: '1.25rem', maxHeight: '720px', overflowY: 'auto' }}>
                
                {/* 1. HEADER TAB */}
                {activeTab === 'header' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={headerCfg.show_header ?? true}
                        onChange={e => updateSection('header', 'show_header', e.target.checked)}
                      />
                      Show Hospital Header Section
                    </label>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Hospital Name Text</label>
                      <input
                        type="text"
                        className="form-control"
                        value={headerCfg.hospital_name || ''}
                        onChange={e => updateSection('header', 'hospital_name', e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Sub-Tagline Text</label>
                      <input
                        type="text"
                        className="form-control"
                        value={headerCfg.tagline || ''}
                        onChange={e => updateSection('header', 'tagline', e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Address Line</label>
                      <input
                        type="text"
                        className="form-control"
                        value={headerCfg.address || ''}
                        onChange={e => updateSection('header', 'address', e.target.value)}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Phone Number</label>
                        <input
                          type="text"
                          className="form-control"
                          value={headerCfg.phone || ''}
                          onChange={e => updateSection('header', 'phone', e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Email / Web URL</label>
                        <input
                          type="text"
                          className="form-control"
                          value={headerCfg.email || ''}
                          onChange={e => updateSection('header', 'email', e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <ImageIcon size={14} color="#1e40af" /> Hospital Official Logo Image File
                      </label>
                      
                      {headerCfg.logo_url ? (
                        <div style={{
                          background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px',
                          padding: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                            <div style={{
                              width: '60px', height: '50px', background: '#ffffff', border: '1px solid #cbd5e1',
                              borderRadius: '6px', padding: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>
                              <img src={headerCfg.logo_url} alt="Uploaded Logo" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                            </div>
                            <div>
                              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>Active Logo Uploaded</div>
                              <div style={{ fontSize: '0.68rem', color: '#64748b', wordBreak: 'break-all', maxWidth: '180px' }}>
                                {headerCfg.logo_url.split('/').pop()}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', margin: 0, padding: '0.3rem 0.6rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Upload size={13} /> Replace
                              <input type="file" accept="image/png,image/jpeg,image/jpg,image/svg+xml" onChange={handleFileUpload} style={{ display: 'none' }} />
                            </label>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', color: '#dc2626', display: 'flex', alignItems: 'center', gap: '4px' }}
                              onClick={() => updateSection('header', 'logo_url', '')}
                            >
                              <Trash2 size={13} /> Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label style={{
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          gap: '0.5rem', padding: '1.5rem 1rem', borderRadius: '10px', border: '2px dashed #93c5fd',
                          background: '#eff6ff', cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s'
                        }}>
                          <Upload size={28} color="#1d4ed8" />
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e40af' }}>
                              {uploadingLogo ? 'Uploading Logo Image...' : 'Click to Upload Hospital Logo'}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                              Supports PNG (transparent recommended), JPG, JPEG, SVG (Max 5MB)
                            </div>
                          </div>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/jpg,image/svg+xml"
                            onChange={handleFileUpload}
                            disabled={uploadingLogo}
                            style={{ display: 'none' }}
                          />
                        </label>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Logo Position</label>
                        <select
                          className="form-control"
                          value={headerCfg.logo_position || 'left'}
                          onChange={e => updateSection('header', 'logo_position', e.target.value)}
                        >
                          <option value="left">Left Aligned</option>
                          <option value="center">Center Aligned</option>
                          <option value="right">Right Aligned</option>
                        </select>
                      </div>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Logo Width (px)</label>
                        <input
                          type="number"
                          className="form-control"
                          value={headerCfg.logo_width || 70}
                          onChange={e => updateSection('header', 'logo_width', parseInt(e.target.value) || 70)}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Header Divider Line Color</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="color"
                          className="form-control"
                          style={{ width: '48px', height: '38px', cursor: 'pointer', padding: '2px' }}
                          value={headerCfg.border_color || '#1e40af'}
                          onChange={e => updateSection('header', 'border_color', e.target.value)}
                        />
                        <input
                          type="text"
                          className="form-control"
                          style={{ flex: 1 }}
                          value={headerCfg.border_color || '#1e40af'}
                          onChange={e => updateSection('header', 'border_color', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. BARCODE & QR TAB */}
                {activeTab === 'barcode' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={barcodeCfg.enabled ?? true}
                        onChange={e => updateSection('barcode', 'enabled', e.target.checked)}
                      />
                      Enable Code Encoding Block
                    </label>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Symbology / Code Type</label>
                      <select
                        className="form-control"
                        value={barcodeCfg.type || 'code128'}
                        onChange={e => updateSection('barcode', 'type', e.target.value)}
                      >
                        <option value="code128">Code128 Barcode (Sample / Lab Tracking)</option>
                        <option value="qr">2D QR Code (Verification Link / Full Data)</option>
                      </select>
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Header / Footer Position</label>
                      <select
                        className="form-control"
                        value={barcodeCfg.position || 'top_right'}
                        onChange={e => updateSection('barcode', 'position', e.target.value)}
                      >
                        <option value="top_right">Top Right Header</option>
                        <option value="top_left">Top Left Header</option>
                        <option value="bottom_right">Bottom Right Footer</option>
                        <option value="bottom_left">Bottom Left Footer</option>
                      </select>
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Encoded Data Source Field</label>
                      <select
                        className="form-control"
                        value={barcodeCfg.data_field || 'report_id'}
                        onChange={e => updateSection('barcode', 'data_field', e.target.value)}
                      >
                        <option value="report_id">Report Reference Number</option>
                        <option value="sample_id">Sample / Barcode ID</option>
                        <option value="patient_id">Patient MRN Code</option>
                        <option value="verification_url">Online Verification Web URL</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* 3. FIELDS TAB */}
                {activeTab === 'fields' && (
                  <div>
                    <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>
                      Toggle which data fields appear on this report format and use ▲ ▼ to reorder.
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {fieldsCfg.map((field, idx) => (
                        <div
                          key={field.key}
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            gap: '0.5rem', padding: '0.6rem 0.75rem', borderRadius: '8px',
                            background: '#f8fafc', border: '1px solid #e2e8f0'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
                            <input
                              type="checkbox"
                              checked={field.visible}
                              onChange={e => updateField(idx, 'visible', e.target.checked)}
                            />
                            <input
                              type="text"
                              className="form-control"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.78rem', height: '30px' }}
                              value={field.label}
                              onChange={e => updateField(idx, 'label', e.target.value)}
                            />
                          </div>
                          <div style={{ display: 'flex', gap: '0.25rem' }}>
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '0.2rem 0.4rem' }}
                              onClick={() => moveField(idx, -1)}
                              disabled={idx === 0}
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '0.2rem 0.4rem' }}
                              onClick={() => moveField(idx, 1)}
                              disabled={idx === fieldsCfg.length - 1}
                            >
                              <ArrowDown size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. FOOTER & SIGNATURES TAB */}
                {activeTab === 'footer' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Custom Footer Text</label>
                      <textarea
                        className="form-control"
                        rows={2}
                        value={footerCfg.custom_text || ''}
                        onChange={e => updateSection('footer', 'custom_text', e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.78rem' }}>Computer-Generated Disclaimer Text</label>
                      <textarea
                        className="form-control"
                        rows={2}
                        value={footerCfg.disclaimer_text || ''}
                        onChange={e => updateSection('footer', 'disclaimer_text', e.target.value)}
                      />
                    </div>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        checked={footerCfg.show_signatures ?? True}
                        onChange={e => updateSection('footer', 'show_signatures', e.target.checked)}
                      />
                      Show Signature Line Blocks
                    </label>

                    {footerCfg.show_signatures && (
                      <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.5rem', color: '#334155' }}>
                          Configured Signature Blocks:
                        </div>
                        {(footerCfg.signature_blocks || []).map((sBlock, sIdx) => (
                          <div key={sBlock.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                            <input
                              type="checkbox"
                              checked={sBlock.enabled}
                              onChange={e => {
                                const sigs = [...(footerCfg.signature_blocks || [])]
                                sigs[sIdx].enabled = e.target.checked
                                updateSection('footer', 'signature_blocks', sigs)
                              }}
                            />
                            <input
                              type="text"
                              className="form-control"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: '28px' }}
                              value={sBlock.label}
                              onChange={e => {
                                const sigs = [...(footerCfg.signature_blocks || [])]
                                sigs[sIdx].label = e.target.value
                                updateSection('footer', 'signature_blocks', sigs)
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 5. STYLING TAB */}
                {activeTab === 'styling' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e40af', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Palette size={16} /> Color Customization Palette
                    </div>

                    {[
                      { key: 'primary_color', label: 'Primary Header & Title Bar Color', defaultVal: '#1e40af', desc: 'Used for report header, document title bar, and table header background' },
                      { key: 'accent_color', label: 'Accent Highlight & Badge Color', defaultVal: '#0284c7', desc: 'Used for secondary badges, highlights, and borders' },
                      { key: 'text_color', label: 'Body Text Color', defaultVal: '#0f172a', desc: 'Used for main report body text and table values' },
                      { key: 'table_border_color', label: 'Table Grid & Divider Border Color', defaultVal: '#cbd5e1', desc: 'Used for table grid lines and container borders' },
                    ].map(item => (
                      <div key={item.key} style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.2rem' }}>{item.label}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b', marginBottom: '0.5rem' }}>{item.desc}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                          <input
                            type="color"
                            className="form-control"
                            style={{ width: '48px', height: '36px', cursor: 'pointer', padding: '2px' }}
                            value={stylingCfg[item.key] || item.defaultVal}
                            onChange={e => updateSection('styling', item.key, e.target.value)}
                          />
                          <input
                            type="text"
                            className="form-control"
                            style={{ flex: 1, height: '36px', fontSize: '0.8rem', fontFamily: 'monospace', fontWeight: 700 }}
                            value={stylingCfg[item.key] || item.defaultVal}
                            onChange={e => updateSection('styling', item.key, e.target.value)}
                          />
                        </div>
                        {/* Preset Swatches */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 600, marginRight: '4px' }}>Presets:</span>
                          {['#1e40af', '#059669', '#dc2626', '#2563eb', '#0f172a', '#0d9488', '#7c3aed', '#d97706'].map(preset => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => updateSection('styling', item.key, preset)}
                              style={{
                                width: '22px', height: '22px', borderRadius: '50%', background: preset,
                                border: (stylingCfg[item.key] || item.defaultVal).toLowerCase() === preset ? '2px solid #000' : '1px solid rgba(0,0,0,0.1)',
                                cursor: 'pointer', transform: (stylingCfg[item.key] || item.defaultVal).toLowerCase() === preset ? 'scale(1.15)' : 'scale(1)',
                                transition: 'all 0.15s'
                              }}
                              title={preset}
                            />
                          ))}
                        </div>
                      </div>
                    ))}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.5rem' }}>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Header Typography</label>
                        <select
                          className="form-control"
                          value={stylingCfg.header_font || 'Helvetica-Bold'}
                          onChange={e => updateSection('styling', 'header_font', e.target.value)}
                        >
                          <option value="Helvetica-Bold">Helvetica Bold (Modern Clean)</option>
                          <option value="Times-Bold">Times Roman Bold (Classic Serif)</option>
                          <option value="Courier-Bold">Courier Bold (Monospace Technical)</option>
                        </select>
                      </div>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Body Typography</label>
                        <select
                          className="form-control"
                          value={stylingCfg.body_font || 'Helvetica'}
                          onChange={e => updateSection('styling', 'body_font', e.target.value)}
                        >
                          <option value="Helvetica">Helvetica Standard</option>
                          <option value="Times-Roman">Times Roman</option>
                          <option value="Courier">Courier Monospace</option>
                        </select>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Paper Size</label>
                        <select
                          className="form-control"
                          value={stylingCfg.paper_size || 'A4'}
                          onChange={e => updateSection('styling', 'paper_size', e.target.value)}
                        >
                          <option value="A4">A4 Standard (210 x 297 mm)</option>
                          <option value="LETTER">US Letter (8.5 x 11 in)</option>
                        </select>
                      </div>
                      <div>
                        <label className="form-label" style={{ fontSize: '0.78rem' }}>Orientation</label>
                        <select
                          className="form-control"
                          value={stylingCfg.page_orientation || 'portrait'}
                          onChange={e => updateSection('styling', 'page_orientation', e.target.value)}
                        >
                          <option value="portrait">Portrait Mode</option>
                          <option value="landscape">Landscape Mode</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. HISTORY TAB */}
                {activeTab === 'history' && (
                  <div>
                    <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>
                      Published layout versions for <strong>{template?.name}</strong>:
                    </p>
                    {(!template?.versions || template.versions.length === 0) ? (
                      <p className="text-muted" style={{ fontSize: '0.8rem' }}>No version history recorded yet.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {template.versions.map(ver => (
                          <div
                            key={ver.id}
                            style={{
                              padding: '0.75rem', borderRadius: '8px', background: '#f8fafc',
                              border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center',
                              justifyContent: 'space-between'
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                                Version {ver.version_number}
                              </div>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                                Published by {ver.published_by_name || 'Super Admin'} on {new Date(ver.published_at).toLocaleString()}
                              </div>
                              {ver.notes && <div style={{ fontSize: '0.72rem', color: '#334155', marginTop: '0.2rem' }}>{ver.notes}</div>}
                            </div>
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ fontSize: '0.72rem', padding: '0.25rem 0.5rem' }}
                              onClick={() => handleRevertVersion(ver.version_number)}
                            >
                              Revert To This
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>

            {/* RIGHT PANEL: REAL-TIME LIVE PREVIEW PANEL */}
            <div style={{
              background: '#cbd5e1', padding: '2rem 1rem', borderRadius: '12px',
              border: '1px solid #94a3b8', minHeight: '750px', display: 'flex',
              flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start'
            }}>
              
              <div style={{
                fontSize: '0.75rem', fontWeight: 700, color: '#334155', textTransform: 'uppercase',
                marginBottom: '1rem', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '0.4rem'
              }}>
                <Eye size={16} color="#1e40af" /> WYSIWYG Real-Time A4 Document Preview
              </div>

              {/* REAL A4 SHEET MOCKUP */}
              <div style={{
                width: '100%', maxWidth: '700px', background: '#ffffff', borderRadius: '4px',
                padding: '2.5rem', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', minHeight: '850px',
                color: stylingCfg.text_color || '#0f172a', fontFamily: 'sans-serif',
                boxSizing: 'border-box'
              }}>

                {/* 1. PREVIEW HEADER */}
                {headerCfg.show_header !== false && (
                  <div>
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      gap: '1rem', marginBottom: '0.75rem'
                    }}>
                      {/* Barcode/QR Top Left if configured */}
                      {barcodeCfg.enabled !== false && barcodeCfg.position === 'top_left' && (
                        <div style={{ textAlign: 'center', background: '#ffffff', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                          {barcodeCfg.type === 'qr' ? (
                            <QRCodeSVG
                              value={
                                barcodeCfg.data_field === 'verification_url'
                                  ? `${window.location.origin}/verify?id=LAB-2026-88492&token=sec_991823`
                                  : barcodeCfg.data_field === 'sample_id'
                                  ? 'SMP-991823'
                                  : barcodeCfg.data_field === 'patient_id'
                                  ? 'MRN-884920'
                                  : 'LAB-2026-88492'
                              }
                              size={64}
                              level="M"
                            />
                          ) : (
                            <Barcode size={42} color="#0f172a" />
                          )}
                          <div style={{ fontSize: '0.58rem', fontWeight: 800, color: stylingCfg.primary_color || '#1e40af', marginTop: '2px' }}>
                            {barcodeCfg.type === 'qr' ? 'VERIFY QR' : 'BARCODE REF'}
                          </div>
                        </div>
                      )}

                      {/* Logo Left */}
                      {headerCfg.logo_position === 'left' && (
                        <div style={{ width: `${headerCfg.logo_width || 70}px` }}>
                          {headerCfg.logo_url ? (
                            <img src={headerCfg.logo_url} alt="Logo" style={{ width: '100%', height: 'auto', objectFit: 'contain' }} />
                          ) : (
                            <div style={{ width: '100%', height: '50px', background: '#eff6ff', borderRadius: '6px', border: '1px dashed #3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, color: '#1e40af' }}>
                              LOGO
                            </div>
                          )}
                        </div>
                      )}

                      {/* Header Text */}
                      <div style={{ flex: 1, textAlign: headerCfg.logo_position === 'center' ? 'center' : 'left' }}>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: stylingCfg.primary_color || '#1e40af', lineHeight: 1.2 }}>
                          {headerCfg.hospital_name || APP_NAME}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 600, marginTop: '2px' }}>
                          {headerCfg.tagline || 'Excellence in Healthcare & Diagnostics'}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                          {headerCfg.address || 'Main Boulevard, Medical City'}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                          Phone: {headerCfg.phone || ''} | Email: {headerCfg.email || ''}
                        </div>
                      </div>

                      {/* Barcode / QR Placement Top Right */}
                      {barcodeCfg.enabled !== false && (barcodeCfg.position === 'top_right' || !barcodeCfg.position) && (
                        <div style={{ textAlign: 'center', background: '#ffffff', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                          {barcodeCfg.type === 'qr' ? (
                            <QRCodeSVG
                              value={
                                barcodeCfg.data_field === 'verification_url'
                                  ? `${window.location.origin}/verify?id=LAB-2026-88492&token=sec_991823`
                                  : barcodeCfg.data_field === 'sample_id'
                                  ? 'SMP-991823'
                                  : barcodeCfg.data_field === 'patient_id'
                                  ? 'MRN-884920'
                                  : 'LAB-2026-88492'
                              }
                              size={64}
                              level="M"
                            />
                          ) : (
                            <Barcode size={42} color="#0f172a" />
                          )}
                          <div style={{ fontSize: '0.58rem', fontWeight: 800, color: stylingCfg.primary_color || '#1e40af', marginTop: '2px' }}>
                            {barcodeCfg.type === 'qr' ? 'VERIFY QR' : 'BARCODE REF'}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Divider Line */}
                    <div style={{
                      height: '2px', background: headerCfg.border_color || stylingCfg.primary_color || '#1e40af',
                      marginBottom: '1.25rem', borderRadius: '2px'
                    }} />
                  </div>
                )}

                {/* 2. PREVIEW DOCUMENT TITLE BAR */}
                <div style={{
                  background: stylingCfg.primary_color || '#1e40af', color: '#ffffff',
                  textAlign: 'center', padding: '0.4rem 1rem', fontSize: '0.85rem',
                  fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em',
                  borderRadius: '4px', marginBottom: '1.25rem'
                }}>
                  {template?.name || 'LABORATORY DIAGNOSTIC REPORT'}
                </div>

                {/* 3. PREVIEW META FIELDS GRID */}
                <div style={{
                  display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1.5rem',
                  background: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '6px',
                  border: `1px solid ${stylingCfg.table_border_color || '#cbd5e1'}`, marginBottom: '1.25rem'
                }}>
                  {fieldsCfg
                    .filter(f => f.visible)
                    .filter(f => !['result_value', 'unit', 'reference_range', 'status_flag'].includes(f.key))
                    .map(f => (
                      <div key={f.key} style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', fontSize: '0.75rem' }}>
                        <span style={{ fontWeight: 700, color: '#334155', minWidth: '120px' }}>{f.label}:</span>
                        <span style={{ color: stylingCfg.text_color || '#0f172a', fontWeight: 500 }}>
                          {f.key === 'patient_name' ? 'Eleanor Vance' :
                           f.key === 'patient_id' ? 'MRN-884920' :
                           f.key === 'age_gender' ? '32 Y / Female' :
                           f.key === 'sample_id' ? 'SMP-991823' :
                           f.key === 'sample_type' ? 'Blood (EDTA)' :
                           f.key === 'collection_time' ? '2026-08-18 09:30 AM' :
                           f.key === 'reporting_time' ? '2026-08-18 04:15 PM' :
                           f.key === 'referred_by' ? 'Dr. Sarah Khan (Consultant)' :
                           f.key === 'test_name' ? 'Complete Blood Count (CBC)' :
                           f.key === 'test_category' ? 'Hematology' : '—'}
                        </span>
                      </div>
                    ))}
                </div>

                {/* 4. DYNAMIC PREVIEW CONTENT TABLE */}
                {selectedType === 'PRESCRIPTION' ? (
                  <div style={{ marginBottom: '1.5rem', overflow: 'hidden', borderRadius: '6px', border: `1px solid ${stylingCfg.table_border_color || '#cbd5e1'}` }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.4rem 0.6rem', color: stylingCfg.primary_color || '#1e40af', background: '#eff6ff', borderBottom: `1px solid ${stylingCfg.table_border_color || '#cbd5e1'}` }}>
                      PRESCRIBED MEDICATIONS & DOSAGE PLAN (Rx)
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                      <thead>
                        <tr style={{ background: stylingCfg.primary_color || '#1e40af', color: '#ffffff' }}>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>MEDICINE NAME & STRENGTH</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>DOSAGE</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>FREQUENCY</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>DURATION</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>INSTRUCTIONS</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderBottom: `1px solid ${stylingCfg.table_border_color || '#e2e8f0'}`, background: '#ffffff' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 600 }}>Augmentin 625mg Tablet</td>
                          <td style={{ padding: '0.5rem 0.75rem' }}>1 Tablet</td>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 800 }}>1-0-1 (BD)</td>
                          <td style={{ padding: '0.5rem 0.75rem' }}>5 Days</td>
                          <td style={{ padding: '0.5rem 0.75rem', color: '#64748b' }}>Take after food with water</td>
                        </tr>
                        <tr style={{ borderBottom: `1px solid ${stylingCfg.table_border_color || '#e2e8f0'}`, background: '#f8fafc' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 600 }}>Panadol 500mg Tablet</td>
                          <td style={{ padding: '0.5rem 0.75rem' }}>1-2 Tablets</td>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 800 }}>1-1-1 (TDS SOS)</td>
                          <td style={{ padding: '0.5rem 0.75rem' }}>3 Days</td>
                          <td style={{ padding: '0.5rem 0.75rem', color: '#64748b' }}>For fever or mild pain</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : selectedType === 'INVOICE' ? (
                  <div style={{ marginBottom: '1.5rem', overflow: 'hidden', borderRadius: '6px', border: `1px solid ${stylingCfg.table_border_color || '#cbd5e1'}` }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                      <thead>
                        <tr style={{ background: stylingCfg.primary_color || '#1e40af', color: '#ffffff' }}>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>DESCRIPTION / SERVICE</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>QTY</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>UNIT PRICE (PKR)</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>AMOUNT (PKR)</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderBottom: `1px solid ${stylingCfg.table_border_color || '#e2e8f0'}`, background: '#ffffff' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 600 }}>OPD Consultant Physician Fee</td>
                          <td style={{ padding: '0.5rem 0.75rem' }}>1</td>
                          <td style={{ padding: '0.5rem 0.75rem' }}>1,500.00</td>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 800 }}>1,500.00</td>
                        </tr>
                        <tr style={{ borderBottom: `1px solid ${stylingCfg.table_border_color || '#e2e8f0'}`, background: '#f8fafc' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 600 }}>CBC Diagnostic Test</td>
                          <td style={{ padding: '0.5rem 0.75rem' }}>1</td>
                          <td style={{ padding: '0.5rem 0.75rem' }}>1,200.00</td>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 800 }}>1,200.00</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ marginBottom: '1.5rem', overflow: 'hidden', borderRadius: '6px', border: `1px solid ${stylingCfg.table_border_color || '#cbd5e1'}` }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                      <thead>
                        <tr style={{ background: stylingCfg.primary_color || '#1e40af', color: '#ffffff' }}>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>TEST EXAMINATION / PARAMETER</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>OBSERVED RESULT</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>UNIT</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>REFERENCE RANGE</th>
                          <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700 }}>STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderBottom: `1px solid ${stylingCfg.table_border_color || '#e2e8f0'}`, background: '#ffffff' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 600 }}>Hemoglobin (Hb)</td>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 800 }}>14.5</td>
                          <td style={{ padding: '0.5rem 0.75rem', color: '#64748b' }}>g/dL</td>
                          <td style={{ padding: '0.5rem 0.75rem', color: '#64748b' }}>13.5 - 17.5</td>
                          <td style={{ padding: '0.5rem 0.75rem', color: '#16a34a', fontWeight: 800 }}>NORMAL</td>
                        </tr>
                        <tr style={{ borderBottom: `1px solid ${stylingCfg.table_border_color || '#e2e8f0'}`, background: '#f8fafc' }}>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 600 }}>Total Leukocyte Count (WBC)</td>
                          <td style={{ padding: '0.5rem 0.75rem', fontWeight: 800 }}>8,200</td>
                          <td style={{ padding: '0.5rem 0.75rem', color: '#64748b' }}>/uL</td>
                          <td style={{ padding: '0.5rem 0.75rem', color: '#64748b' }}>4,000 - 11,000</td>
                          <td style={{ padding: '0.5rem 0.75rem', color: '#16a34a', fontWeight: 800 }}>NORMAL</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 5. PREVIEW CLINICAL NOTES */}
                <div style={{ marginBottom: '1.5rem', fontSize: '0.72rem', color: '#334155' }}>
                  <div style={{ fontWeight: 700, marginBottom: '2px', color: '#0f172a' }}>CLINICAL INTERPRETATION & NOTES:</div>
                  <i>Patient sample exhibits normal erythrocyte morphology. Slight elevation in fasting glucose levels noted.</i>
                </div>

                {/* 6. PREVIEW SIGNATURES */}
                {footerCfg.show_signatures !== false && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '2.5rem', textAlign: 'center' }}>
                    {(footerCfg.signature_blocks || [])
                      .filter(s => s.enabled)
                      .map(s => (
                        <div key={s.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <div style={{ height: '35px' }} />
                          <div style={{ width: '80%', height: '1px', background: '#94a3b8', marginBottom: '4px' }} />
                          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#0f172a' }}>{s.label}</div>
                          <div style={{ fontSize: '0.62rem', color: '#64748b' }}>HMS Certified Staff</div>
                        </div>
                      ))}
                  </div>
                )}

                {/* 7. PREVIEW FOOTER & DISCLAIMER */}
                <div style={{ marginTop: '2rem', borderTop: `1px solid ${stylingCfg.table_border_color || '#e2e8f0'}`, paddingTop: '0.75rem', textAlign: 'center' }}>
                  {footerCfg.custom_text && (
                    <div style={{ fontSize: '0.68rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                      {footerCfg.custom_text}
                    </div>
                  )}
                  {footerCfg.disclaimer_text && (
                    <div style={{ fontSize: '0.62rem', color: '#64748b', fontStyle: 'italic', marginBottom: '8px' }}>
                      {footerCfg.disclaimer_text}
                    </div>
                  )}

                  {/* Bottom Barcode / QR Placement */}
                  {barcodeCfg.enabled !== false && barcodeCfg.position && barcodeCfg.position.startsWith && barcodeCfg.position.startsWith('bottom') && (
                    <div style={{
                      display: 'flex', justifyContent: barcodeCfg.position === 'bottom_right' ? 'flex-end' : 'flex-start',
                      marginTop: '8px'
                    }}>
                      <div style={{ textAlign: 'center', background: '#ffffff', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                        {barcodeCfg.type === 'qr' ? (
                          <QRCodeSVG
                            value={
                              barcodeCfg.data_field === 'verification_url'
                                ? `${window.location.origin}/verify?id=LAB-2026-88492&token=sec_991823`
                                : barcodeCfg.data_field === 'sample_id'
                                ? 'SMP-991823'
                                : barcodeCfg.data_field === 'patient_id'
                                ? 'MRN-884920'
                                : 'LAB-2026-88492'
                            }
                            size={64}
                            level="M"
                          />
                        ) : (
                          <Barcode size={42} color="#0f172a" />
                        )}
                        <div style={{ fontSize: '0.58rem', fontWeight: 800, color: stylingCfg.primary_color || '#1e40af', marginTop: '2px' }}>
                          {barcodeCfg.type === 'qr' ? 'VERIFY QR' : 'BARCODE REF'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              </div>

            </div>

          </div>
        )}

      </div>
    </DashboardLayout>
  )
}
