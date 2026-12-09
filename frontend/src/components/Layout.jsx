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

  // Close mobile sidebar on route navigation
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#202938] font-sans flex overflow-x-hidden">
      {/* Persistent Desktop Sidebar (256px) + Mobile/Tablet Slide-Out Drawer */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Navbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-5 min-w-0">
          {accessBanner && (
            <div className="p-3.5 bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] rounded-xl text-xs font-semibold flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span className="truncate">{accessBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setAccessBanner('')}
                className="text-[#B91C1C] hover:opacity-75 p-1 cursor-pointer shrink-0"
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

      {/* Persistent AI Assistant */}
      <ErrorBoundary fallback={null}>
        <PanelChatbot />
      </ErrorBoundary>
    </div>
  );
};
