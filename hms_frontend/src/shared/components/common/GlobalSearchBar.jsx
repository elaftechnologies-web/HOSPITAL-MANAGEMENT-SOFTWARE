import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, User, Stethoscope, Calendar, ArrowRight, Loader2, X } from 'lucide-react'

export default function GlobalSearchBar() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const inputRef = useRef(null)
  const dropdownRef = useRef(null)

  // Listen for Ctrl+K or / shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      } else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        inputRef.current?.focus()
      } else if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target) && inputRef.current && !inputRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Debounce API search
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults(null)
      setIsOpen(false)
      return
    }

    setLoading(true)
    setIsOpen(true)

    const handler = setTimeout(async () => {
      try {
        const token = localStorage.getItem('hms_access_token') || localStorage.getItem('token') || ''
        const res = await fetch(`/api/v1/analytics/global-search/?q=${encodeURIComponent(query.trim())}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        if (res.ok) {
          const data = await res.json()
          setResults(data)
        }
      } catch {
        // silent fail
      } finally {
        setLoading(false)
      }
    }, 300)

    return () => clearTimeout(handler)
  }, [query])

  const handleSelectResult = (link) => {
    setIsOpen(false)
    setQuery('')
    navigate(link)
  }

  const hasResults = results && (
    (results.patients && results.patients.length > 0) ||
    (results.staff && results.staff.length > 0) ||
    (results.appointments && results.appointments.length > 0)
  )

  return (
    <div style={{ position: 'relative', width: '360px', maxWidth: '100%' }}>
      {/* Search Input Box */}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <Search size={16} style={{ position: 'absolute', left: 12, color: '#94a3b8', pointerEvents: 'none' }} />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (query.trim().length >= 2) setIsOpen(true) }}
          placeholder="Search patients, staff, appointments... (Ctrl+K)"
          style={{
            width: '100%',
            padding: '7px 60px 7px 36px',
            borderRadius: '10px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            fontSize: '0.82rem',
            fontWeight: 500,
            color: '#0f172a',
            outline: 'none',
            transition: 'all 0.2s ease'
          }}
        />

        <div style={{ position: 'absolute', right: 10, display: 'flex', alignItems: 'center', gap: '4px' }}>
          {loading ? (
            <Loader2 size={14} style={{ color: '#2563eb', animation: 'spin 1s linear infinite' }} />
          ) : query ? (
            <button
              onClick={() => { setQuery(''); setIsOpen(false) }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0 }}
            >
              <X size={14} />
            </button>
          ) : (
            <kbd style={{
              background: '#e2e8f0', color: '#64748b', borderRadius: '4px',
              padding: '2px 5px', fontSize: '0.68rem', fontWeight: 700, fontFamily: 'monospace'
            }}>
              Ctrl K
            </kbd>
          )}
        </div>
      </div>

      {/* Dropdown Modal Results */}
      {isOpen && (
        <div
          ref={dropdownRef}
          style={{
            position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0,
            background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0',
            boxShadow: '0 12px 32px rgba(15, 23, 42, 0.15)', zIndex: 3000,
            maxHeight: '420px', overflowY: 'auto', padding: '0.75rem 0'
          }}
        >
          {loading && !results && (
            <div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8', fontSize: '0.82rem' }}>
              Searching HMS database...
            </div>
          )}

          {!loading && !hasResults && (
            <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
              🔍 No records found matching "<strong>{query}</strong>"
            </div>
          )}

          {results && (
            <div>
              {/* PATIENTS SECTION */}
              {results.patients && results.patients.length > 0 && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ padding: '4px 16px', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <User size={13} color="#2563eb" /> Patients ({results.patients.length})
                  </div>
                  {results.patients.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => handleSelectResult(p.link)}
                      style={{
                        padding: '8px 16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between',
                        alignItems: 'center', transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{p.subtext}</div>
                      </div>
                      <ArrowRight size={14} color="#94a3b8" />
                    </div>
                  ))}
                </div>
              )}

              {/* STAFF SECTION */}
              {results.staff && results.staff.length > 0 && (
                <div style={{ marginBottom: '0.75rem' }}>
                  <div style={{ padding: '4px 16px', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Stethoscope size={13} color="#059669" /> Doctors & Staff ({results.staff.length})
                  </div>
                  {results.staff.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => handleSelectResult(s.link)}
                      style={{
                        padding: '8px 16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between',
                        alignItems: 'center', transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>{s.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{s.subtext}</div>
                      </div>
                      <ArrowRight size={14} color="#94a3b8" />
                    </div>
                  ))}
                </div>
              )}

              {/* APPOINTMENTS SECTION */}
              {results.appointments && results.appointments.length > 0 && (
                <div>
                  <div style={{ padding: '4px 16px', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Calendar size={13} color="#7c3aed" /> Appointments ({results.appointments.length})
                  </div>
                  {results.appointments.map((a) => (
                    <div
                      key={a.id}
                      onClick={() => handleSelectResult(a.link)}
                      style={{
                        padding: '8px 16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between',
                        alignItems: 'center', transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>{a.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{a.subtext}</div>
                      </div>
                      <ArrowRight size={14} color="#94a3b8" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
