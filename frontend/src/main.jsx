import React from 'react'
import ReactDOM from 'react-dom/client'
import './i18n/i18n'
import App from './App.jsx'
import './index.css'
import { ErrorBoundary } from './components/ErrorBoundary.jsx'

// Global diagnostic error catchers to prevent silent crashes
window.addEventListener('error', (event) => {
  console.error('[PharmaPulse Diagnostic] Window Error:', event.error || event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  console.warn('[PharmaPulse Diagnostic] Unhandled Promise Rejection:', event.reason);
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)

