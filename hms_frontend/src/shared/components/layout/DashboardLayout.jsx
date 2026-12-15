import Sidebar from './Sidebar'
import ErrorBoundary from '../ErrorBoundary'
import NotificationBell from '../notifications/NotificationBell'
import GlobalSearchBar from '../common/GlobalSearchBar'
import ForcePasswordChangeModal from '../../../modules/auth/components/ForcePasswordChangeModal'
import { useNotificationsWS } from '../../../hooks/useNotificationsWS.jsx'

export default function DashboardLayout({ children, title, isFullScreen }) {
  // Mount WebSocket notifications listener across all role dashboards
  const { markReadViaWS, markAllReadViaWS } = useNotificationsWS()

  if (isFullScreen) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100vw',
        minHeight: '100vh',
        background: 'var(--color-bg-primary)',
        padding: '1rem',
        boxSizing: 'border-box',
        overflowX: 'hidden'
      }}>
        <ForcePasswordChangeModal />
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </div>
    )
  }

  return (
    <div className="app-layout">
      <ForcePasswordChangeModal />
      <Sidebar />
      <div className="main-content">
        <header className="topbar">
          <div className="topbar-title">{title}</div>
          <GlobalSearchBar />
          <div className="topbar-actions">
            <NotificationBell
              onMarkRead={markReadViaWS}
              onMarkAllRead={markAllReadViaWS}
            />
          </div>
        </header>
        <main className="page-container">
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}

