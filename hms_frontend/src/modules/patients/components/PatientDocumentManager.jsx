import React, { useState, useEffect } from 'react'
import {
  FileText, Upload, Search, Filter, Eye, Trash2, Lock,
  Plus, FilePlus, Image as ImageIcon, ShieldAlert, CheckCircle2, X
} from 'lucide-react'
import toast from 'react-hot-toast'
import DocumentViewerModal from '../../../shared/components/documents/DocumentViewerModal'

const CATEGORY_MAP = {
  all: { label: 'All Documents', icon: FileText, color: '#3b82f6' },
  consent_form: { label: 'Consent Forms', icon: ShieldAlert, color: '#ef4444' },
  lab_report: { label: 'Lab Reports', icon: FileText, color: '#f59e0b' },
  radiology_film: { label: 'Radiology Films / Scans', icon: ImageIcon, color: '#8b5cf6' },
  prescription: { label: 'Prescriptions', icon: FileText, color: '#10b981' },
  id_insurance: { label: 'ID & Insurance', icon: FileText, color: '#06b6d4' },
  discharge_summary: { label: 'Discharge Summaries', icon: FileText, color: '#ec4899' },
  other: { label: 'Other', icon: FileText, color: '#64748b' },
}

export default function PatientDocumentManager({ patientId, patientName }) {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploading, setUploading] = useState(false)

  const fetchDocuments = async () => {
    setLoading(true)
    try {
      let url = `/api/v1/patients/documents/?patient=${patientId}`
      if (activeCategory !== 'all') {
        url += `&category=${activeCategory}`
      }
      if (searchQuery) {
        url += `&search=${encodeURIComponent(searchQuery)}`
      }

      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('hms_access_token') || localStorage.getItem('token') || ''}`,
        },
      })
      if (!res.ok) throw new Error('Failed to fetch documents')
      const data = await res.json()
      setDocuments(data.results || data || [])
    } catch (err) {
      toast.error('Failed to load patient documents')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (patientId) fetchDocuments()
  }, [patientId, activeCategory, searchQuery])

  const handleUploadSubmit = async (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    formData.append('patient', patientId)

    const fileInput = e.target.elements.file
    if (!fileInput.files || fileInput.files.length === 0) {
      toast.error('Please select a file to upload')
      return
    }

    setUploading(true)
    try {
      const res = await fetch('/api/v1/patients/documents/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('hms_access_token') || localStorage.getItem('token') || ''}`,
        },
        body: formData,
      })

      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.detail || 'Upload failed')
      }

      toast.success('✅ Document uploaded successfully!')
      setShowUploadModal(false)
      fetchDocuments()
    } catch (err) {
      toast.error(err.message || 'Error uploading document')
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteDocument = async (docId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return

    try {
      const res = await fetch(`/api/v1/patients/documents/${docId}/`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('hms_access_token') || localStorage.getItem('token') || ''}`,
        },
      })
      if (!res.ok) throw new Error('Delete failed')
      toast.success('Document deleted')
      fetchDocuments()
    } catch (err) {
      toast.error('Could not delete document')
    }
  }

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 KB'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  return (
    <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText color="#3b82f6" size={24} /> Medical Records & Document Archiving
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.2rem 0 0' }}>
            Digital file repository for {patientName || 'patient'}. Supports PDFs, Radiology Films & Scanned Docs.
          </p>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          style={{
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            padding: '0.6rem 1.25rem',
            fontWeight: 700,
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(37,99,235,0.25)',
          }}
        >
          <Upload size={16} /> Upload New Document
        </button>
      </div>

      {/* Category Tabs / Filters */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '1.25rem' }}>
        {Object.entries(CATEGORY_MAP).map(([key, meta]) => {
          const isActive = activeCategory === key
          return (
            <button
              key={key}
              onClick={() => setActiveCategory(key)}
              style={{
                padding: '6px 14px',
                borderRadius: '20px',
                border: `1px solid ${isActive ? meta.color : '#e2e8f0'}`,
                background: isActive ? meta.color : '#f8fafc',
                color: isActive ? '#ffffff' : '#475569',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease',
              }}
            >
              {meta.label}
            </button>
          )
        })}
      </div>

      {/* Search Input */}
      <div style={{ marginBottom: '1.25rem', position: 'relative' }}>
        <Search size={18} style={{ position: 'absolute', left: 12, top: 10, color: '#94a3b8' }} />
        <input
          type="text"
          placeholder="Search documents by title or clinical notes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 12px 8px 38px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '0.88rem',
            outline: 'none',
          }}
        />
      </div>

      {/* Document Grid / List */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>Loading patient document archives...</div>
      ) : documents.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', border: '2px dashed #cbd5e1' }}>
          <FilePlus size={48} style={{ color: '#cbd5e1', marginBottom: '12px' }} />
          <h4 style={{ color: '#475569', margin: '0 0 6px' }}>No documents uploaded yet</h4>
          <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: 0 }}>
            Click "Upload New Document" above to attach consent forms, lab reports, or radiology scans.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
          {documents.map((doc) => {
            const meta = CATEGORY_MAP[doc.category] || CATEGORY_MAP.other
            return (
              <div
                key={doc.id}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '1rem',
                  background: '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: '12px',
                        background: `${meta.color}15`,
                        color: meta.color,
                        border: `1px solid ${meta.color}30`,
                      }}
                    >
                      {doc.category_display}
                    </span>
                    {doc.is_confidential && (
                      <span title="Confidential Document" style={{ color: '#ef4444' }}>
                        <Lock size={16} />
                      </span>
                    )}
                  </div>

                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', margin: '0 0 6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {doc.title}
                  </h4>

                  {doc.notes && (
                    <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 10px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {doc.notes}
                    </p>
                  )}

                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{formatFileSize(doc.file_size_bytes)}</span>
                    <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div style={{ display: 'flex', gap: '8px', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #f1f5f9' }}>
                  <button
                    onClick={() => setSelectedDoc(doc)}
                    style={{
                      flex: 1,
                      padding: '6px',
                      borderRadius: '6px',
                      border: '1px solid #3b82f6',
                      background: '#eff6ff',
                      color: '#2563eb',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                  >
                    <Eye size={14} /> Preview
                  </button>
                  <button
                    onClick={() => handleDeleteDocument(doc.id)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: '#dc2626',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    title="Delete Document"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* UPLOAD MODAL */}
      {showUploadModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(4px)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '520px', padding: '1.5rem', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>Upload Patient Medical Record</h3>
              <button onClick={() => setShowUploadModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleUploadSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Document Title *
                </label>
                <input
                  name="title"
                  type="text"
                  required
                  placeholder="e.g. Chest X-Ray Report, Admission Consent Form"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Category *
                </label>
                <select
                  name="category"
                  required
                  defaultValue="other"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                >
                  <option value="consent_form">Consent Form</option>
                  <option value="lab_report">Lab Report</option>
                  <option value="radiology_film">Radiology Film / Scan</option>
                  <option value="prescription">Prescription</option>
                  <option value="id_insurance">ID & Insurance Document</option>
                  <option value="discharge_summary">Discharge Summary</option>
                  <option value="other">Other Document</option>
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Select File (PDF, PNG, JPG, DOCX) *
                </label>
                <input
                  name="file"
                  type="file"
                  required
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                  style={{ width: '100%', padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                  Clinical / Administrative Notes
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Optional details or instructions..."
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#475569' }}>
                  <input type="checkbox" name="is_confidential" value="true" />
                  🔒 Mark as Confidential Document (Clinical Staff / Admin view only)
                </label>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#475569', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
                >
                  {uploading ? 'Uploading...' : 'Submit & Archiving'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {selectedDoc && (
        <DocumentViewerModal
          document={selectedDoc}
          onClose={() => setSelectedDoc(null)}
        />
      )}
    </div>
  )
}
