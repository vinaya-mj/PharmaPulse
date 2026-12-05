import React from 'react';
import { AlertTriangle, RefreshCw, Home, ShieldAlert } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled React Error caught by ErrorBoundary:', error, errorInfo);
    this.setState({ errorInfo });

    // Store diagnostic info safely in sessionStorage for review
    try {
      const recentErrors = JSON.parse(sessionStorage.getItem('pharmapulse_errors') || '[]');
      recentErrors.unshift({
        message: error?.message || 'Unknown Error',
        stack: error?.stack || '',
        componentStack: errorInfo?.componentStack || '',
        timestamp: new Date().toISOString(),
        url: window.location.href,
      });
      sessionStorage.setItem('pharmapulse_errors', JSON.stringify(recentErrors.slice(0, 10)));
    } catch {
      // Ignore storage errors
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 font-sans">
          <div className="bg-white rounded-3xl p-6 sm:p-10 max-w-lg w-full border border-slate-200 shadow-xl space-y-6 text-center animate-in fade-in duration-300">
            <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto border border-rose-100 shadow-inner">
              <ShieldAlert className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-200/60">
                Application Stability Guard
              </span>
              <h2 className="text-2xl font-black text-navy-950 tracking-tight">
                Temporary Display Issue
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                PharmaPulse prevented a screen crash. Your database records, active inventory, and account session remain completely safe.
              </p>
            </div>

            {/* Error snippet for quick diagnostics */}
            {this.state.error?.message && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-left">
                <p className="text-[10px] font-bold uppercase text-slate-400">Diagnostic Details</p>
                <p className="text-xs font-mono text-slate-700 break-words mt-0.5">
                  {this.state.error.message}
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Application</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-navy-950 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Return to Portal</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
export default ErrorBoundary;
