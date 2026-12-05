import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Menu,
  Bell,
  LogOut,
  User as UserIcon,
  ShieldAlert,
  Film,
  Search,
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { NotificationDrawer } from './NotificationDrawer';
import { LanguageSelector } from './LanguageSelector';
import { Logo } from './Logo';
import { TutorialModal } from './TutorialModal';

export const Navbar = ({ onToggleSidebar }) => {
  const { user, role, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const { t } = useTranslation();

  const getInitialTutorialTab = () => {
    if (role === 'pharmacy_owner') return 'pharmacy';
    if (['admin', 'state_admin', 'STATE_ADMIN'].includes(role)) return 'admin';
    return 'customer';
  };

  return (
    <>
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          {/* Hamburger Menu Button (☰) - Works on Desktop, Tablet, and Mobile */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className="flex items-center gap-2 px-3 py-2 text-navy-900 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-xs shadow-2xs group"
            title="Open Navigation Menu (☰)"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5 transition-transform group-hover:scale-110" />
            <span className="hidden md:inline font-bold">Menu</span>
          </button>

          {/* Logo in Navbar: [ Circular Icon ] PharmaPulse */}
          <Link to="/" className="flex items-center gap-2 group" data-navbar-logo="true">
            <Logo size="sm" showText={true} textClass="text-navy-900" pulseColor="text-emerald-600" isNavbarLogo={true} />
          </Link>

          {/* Pending verification notice for pharmacy owners */}
          {role === 'pharmacy_owner' && user?.pharmacy && user.pharmacy.status !== 'approved' && user.pharmacy.status !== 'verified' && (
            <div className="hidden lg:flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-900 text-xs px-3 py-1.5 rounded-xl font-medium">
              <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>
                Status: <strong>{String(user.pharmacy.status || 'pending').replace(/_/g, ' ').toUpperCase()}</strong>. Documents under admin review.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Tutorials Access Button */}
          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            title="Open Video Tutorials & Walkthrough"
          >
            <Film className="w-3.5 h-3.5 text-emerald-600" />
            <span>Tutorials</span>
          </button>

          {/* Language Selector Dropdown */}
          <LanguageSelector variant="light" />

          {/* Notification Button */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative p-2 text-slate-600 hover:text-navy-900 hover:bg-slate-100 rounded-xl transition-colors"
            title={t('notifications', 'Notifications')}
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse shadow-sm">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* User Profile Avatar & Role */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-navy-900 to-emerald-600 text-white font-black flex items-center justify-center text-sm shadow-xs">
              {user?.full_name?.charAt(0)?.toUpperCase() || 'P'}
            </div>
            <div className="hidden xl:block text-left text-xs">
              <p className="font-bold text-navy-900 leading-tight">{user?.full_name}</p>
              <p className="text-[10px] text-slate-500 font-medium capitalize">
                {user?.role?.replace('_', ' ')}
              </p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            type="button"
            onClick={logout}
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
            title={t('signOut', 'Log Out')}
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <NotificationDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        initialTab={getInitialTutorialTab()}
      />
    </>
  );
};
