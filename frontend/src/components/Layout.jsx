import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert, X } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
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

  // Close drawer on route navigation (for mobile/tablet overlay behavior)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  // Lock background scrolling on mobile/tablet when drawer is open & allow Escape to close
  useEffect(() => {
    const syncBodyScroll = () => {
      if (sidebarOpen && window.innerWidth < 1024) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };

    syncBodyScroll();
    window.addEventListener('resize', syncBodyScroll);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('resize', syncBodyScroll);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#202938] font-sans flex overflow-x-hidden">
      {/* Collapsible Sidebar (Desktop push-sidebar + Mobile/Tablet slide-out drawer) */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Shell */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-out ${
          sidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
        }`}
      >
        <Navbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />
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
