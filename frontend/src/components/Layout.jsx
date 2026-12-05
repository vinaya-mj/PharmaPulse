import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert, X } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { RegulatoryDisclaimer } from './RegulatoryDisclaimer';
import { PanelChatbot } from './PanelChatbot';
import { ErrorBoundary } from './ErrorBoundary';

export const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [accessBanner, setAccessBanner] = useState('');

  useEffect(() => {
    if (location.state?.accessDeniedMessage) {
      setAccessBanner(location.state.accessDeniedMessage);
      navigate(location.pathname + location.search, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans flex flex-col">
      {/* Navigation Drawer that opens upon clicking ☰ Hamburger button */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onToggleSidebar={() => setSidebarOpen(prev => !prev)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-4">
          {accessBanner && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-bold flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{accessBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setAccessBanner('')}
                className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                aria-label="Dismiss access denied message"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          <RegulatoryDisclaimer compact={true} />
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {/* Persistent AI Assistant grounded in database across all 4 panels */}
      <ErrorBoundary fallback={null}>
        <PanelChatbot />
      </ErrorBoundary>
    </div>
  );
};
