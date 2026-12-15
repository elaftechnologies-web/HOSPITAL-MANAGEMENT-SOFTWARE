import React from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('HMS System ErrorBoundary caught an error:', error, errorInfo)
    this.setState({ errorInfo })
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null })
    window.location.reload()
  }

  handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorInfo: null })
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '80vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          fontFamily: "'Inter', sans-serif"
        }}>
          <div style={{
            maxWidth: 540,
            width: '100%',
            background: 'var(--color-bg-card, #ffffff)',
            border: '1px solid var(--color-border, #e2e8f0)',
            borderRadius: '16px',
            padding: '2.5rem',
            textAlign: 'center',
            boxShadow: '0 10px 30px rgba(0,0,0,0.08)'
          }}>
            <div style={{
              width: 60,
              height: 60,
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem',
              color: '#ef4444'
            }}>
              <AlertTriangle size={32} />
            </div>

            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-text-primary, #0f172a)', marginBottom: '0.5rem' }}>
              Something went wrong
            </h2>

            <p style={{ color: 'var(--color-text-secondary, #64748b)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              This tab encountered an unexpected error while loading. You can refresh or return to the dashboard.
            </p>

            {this.state.error?.message && (
              <div style={{
                background: 'var(--color-bg-secondary, #f8fafc)',
                border: '1px solid var(--color-border, #e2e8f0)',
                borderRadius: '8px',
                padding: '0.75rem 1rem',
                fontSize: '0.78rem',
                color: '#ef4444',
                fontFamily: 'monospace',
                textAlign: 'left',
                marginBottom: '1.5rem',
                maxHeight: 120,
                overflowY: 'auto'
              }}>
                {this.state.error.message}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                onClick={this.handleReset}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.2rem', borderRadius: '10px' }}
              >
                <RefreshCw size={16} /> Reload Tab
              </button>

              <button
                onClick={this.handleGoHome}
                className="btn btn-ghost"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.2rem', borderRadius: '10px' }}
              >
                <Home size={16} /> Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
