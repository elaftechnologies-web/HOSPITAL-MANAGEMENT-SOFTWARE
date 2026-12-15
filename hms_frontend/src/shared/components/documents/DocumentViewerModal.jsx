import React, { useState } from 'react'
import { X, Download, FileText, ZoomIn, ZoomOut, RotateCw, ExternalLink, Lock } from 'lucide-react'

export default function DocumentViewerModal({ document: doc, onClose }) {
  const [zoom, setZoom] = useState(100)
  const [rotation, setRotation] = useState(0)

  if (!doc) return null

  const isPdf = doc.file_type?.toLowerCase() === 'pdf' || doc.file_url?.toLowerCase().endsWith('.pdf')
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(doc.file_type?.toLowerCase()) ||
                  /\.(png|jpg|jpeg|webp|gif|svg)$/i.test(doc.file_url || '')

  const handleDownload = () => {
    if (doc.file_url) {
      window.open(doc.file_url, '_blank')
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.85)',
        backdropFilter: 'blur(8px)',
        zIndex: 2500,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          padding: '12px 24px',
          background: '#0f172a',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #1e293b',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '8px',
              background: 'rgba(59, 130, 246, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#3b82f6',
            }}
          >
            <FileText size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {doc.title}
              {doc.is_confidential && (
                <span style={{ fontSize: '0.7rem', padding: '2px 8px', background: '#ef4444', color: '#fff', borderRadius: '12px', fontWeight: 800 }}>
                  🔒 CONFIDENTIAL
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              Category: {doc.category_display} &nbsp;|&nbsp; Uploaded by {doc.uploaded_by_name || 'Staff'} on {new Date(doc.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {isImage && (
            <>
              <button
                onClick={() => setZoom(prev => Math.max(50, prev - 25))}
                style={{ background: '#1e293b', border: 'none', color: '#fff', padding: '6px', borderRadius: '6px', cursor: 'pointer' }}
                title="Zoom Out"
              >
                <ZoomOut size={16} />
              </button>
              <span style={{ fontSize: '0.8rem', color: '#94a3b8', minWidth: '40px', textAlign: 'center' }}>{zoom}%</span>
              <button
                onClick={() => setZoom(prev => Math.min(300, prev + 25))}
                style={{ background: '#1e293b', border: 'none', color: '#fff', padding: '6px', borderRadius: '6px', cursor: 'pointer' }}
                title="Zoom In"
              >
                <ZoomIn size={16} />
              </button>
              <button
                onClick={() => setRotation(prev => (prev + 90) % 360)}
                style={{ background: '#1e293b', border: 'none', color: '#fff', padding: '6px', borderRadius: '6px', cursor: 'pointer' }}
                title="Rotate"
              >
                <RotateCw size={16} />
              </button>
            </>
          )}

          <button
            onClick={handleDownload}
            style={{
              padding: '6px 14px',
              background: '#3b82f6',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Download size={14} /> Download File
          </button>

          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
          >
            <X size={22} />
          </button>
        </div>
      </div>

      {/* Main Preview Area */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          overflow: 'auto',
          background: '#090d16',
        }}
      >
        {isPdf ? (
          <iframe
            src={`${doc.file_url}#toolbar=0`}
            title={doc.title}
            style={{
              width: '100%',
              maxWidth: '1000px',
              height: '100%',
              border: 'none',
              borderRadius: '8px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            }}
          />
        ) : isImage ? (
          <div style={{ overflow: 'auto', maxHeight: '100%', maxWidth: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img
              src={doc.file_url}
              alt={doc.title}
              style={{
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                transition: 'transform 0.2s ease',
                maxHeight: '80vh',
                maxWidth: '90vw',
                borderRadius: '8px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                objectFit: 'contain',
              }}
            />
          </div>
        ) : (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px' }}>
            <FileText size={64} style={{ opacity: 0.4, marginBottom: '16px' }} />
            <h3 style={{ color: '#ffffff', margin: '0 0 8px' }}>Preview Not Available</h3>
            <p style={{ margin: '0 0 20px', fontSize: '0.88rem' }}>
              This file type ({doc.file_type || 'binary'}) cannot be previewed directly in browser.
            </p>
            <button
              onClick={handleDownload}
              style={{
                padding: '10px 20px',
                background: '#3b82f6',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <ExternalLink size={16} /> Open / Download File
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
