import React, { useState, useEffect, useRef } from 'react'
import { Search, X, Loader2 } from 'lucide-react'

export default function SearchBar({
  value = '',
  onChange,
  onSearch,
  placeholder = 'Search records...',
  debounceTime = 300,
  loading = false,
  autoFocus = false,
  className = '',
  style = {}
}) {
  const [searchTerm, setSearchTerm] = useState(value)
  const isFirstRender = useRef(true)

  // Sync internal state if external value changes
  useEffect(() => {
    setSearchTerm(value)
  }, [value])

  // Debounce logic for firing search
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    const handler = setTimeout(() => {
      if (onChange) onChange(searchTerm)
      if (onSearch) onSearch(searchTerm)
    }, debounceTime)

    return () => clearTimeout(handler)
  }, [searchTerm, debounceTime])

  const handleClear = () => {
    setSearchTerm('')
    if (onChange) onChange('')
    if (onSearch) onSearch('')
  }

  return (
    <div
      className={`search-bar-container ${className}`}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        width: '100%',
        ...style
      }}
    >
      <Search
        size={18}
        style={{
          position: 'absolute',
          left: 12,
          color: '#94a3b8',
          pointerEvents: 'none'
        }}
      />

      <input
        type="text"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        style={{
          width: '100%',
          padding: '9px 38px 9px 38px',
          borderRadius: '10px',
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          color: '#0f172a',
          fontSize: '0.88rem',
          fontWeight: 500,
          outline: 'none',
          transition: 'all 0.2s ease',
          boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
        }}
        onFocus={(e) => (e.target.style.borderColor = '#2563eb')}
        onBlur={(e) => (e.target.style.borderColor = '#cbd5e1')}
      />

      <div style={{ position: 'absolute', right: 10, display: 'flex', alignItems: 'center', gap: '4px' }}>
        {loading && (
          <Loader2
            size={16}
            style={{
              color: '#3b82f6',
              animation: 'spin 1s linear infinite'
            }}
          />
        )}

        {!loading && searchTerm && (
          <button
            type="button"
            onClick={handleClear}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2px',
              borderRadius: '50%',
              transition: 'color 0.15s ease'
            }}
            title="Clear search"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
