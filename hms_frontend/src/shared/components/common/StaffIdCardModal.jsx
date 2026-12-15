import React from 'react'
import StaffProfileView from './StaffProfileView'

export default function StaffIdCardModal({ isOpen, onClose, staffData = null }) {
  if (!isOpen) return null

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
      overflowY: 'auto'
    }}>
      <div style={{
        maxWidth: '720px', width: '100%', maxHeight: '90vh', overflowY: 'auto',
        borderRadius: '16px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)'
      }}>
        <StaffProfileView staff={staffData} onClose={onClose} defaultTab="id_card" />
      </div>
    </div>
  )
}
