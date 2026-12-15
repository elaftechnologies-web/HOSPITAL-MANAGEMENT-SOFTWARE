import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes/index.jsx'
import ErrorBoundary from './shared/components/ErrorBoundary'

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppRoutes />
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
