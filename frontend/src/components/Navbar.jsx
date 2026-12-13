import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Menu,
  Bell,
  LogOut,
  User as UserIcon,
  ShieldAlert,
  Film,
  Settings,
  ChevronDown,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotifications } from '../context/NotificationContext';
import { NotificationDrawer } from './NotificationDrawer';
import { LanguageSelector } from './LanguageSelector';
import { Logo } from './Logo';
import { TutorialModal } from './TutorialModal';

const ROUTE_TITLES = {
  '/customer/dashboard': 'Customer Dashboard',
  '/customer/prescription-analyzer': 'Prescription Analyzer',
  '/search': 'Search Medicines',
  '/customer/nearby': 'Nearby Pharmacies',
  '/customer/medicine-details': 'Medicine Details',
  '/customer/price-comparison': 'Price Comparison',
  '/my-requests': 'Pickup Holds & QR Codes',
  '/customer/requests': 'Pickup Holds & QR Codes',
  '/customer/history': 'Medicine Request History',
  '/customer/notifications': 'Notifications',
  '/customer/profile': 'My Profile',
  '/customer/settings': 'Settings',
  '/customer/support': 'Help & Support',
  '/customer/panel-guide': 'Panel Guide & Features',
  '/pharmacy/dashboard': 'Pharmacy Dashboard',
  '/pharmacy/inventory': 'Medicine Inventory',
  '/pharmacy/add-medicine': 'Add Medicine & Batch',
  '/pharmacy/batches': 'Batch Management',
  '/pharmacy/sales': 'Sales Management',
  '/pharmacy/requests': 'Patient Requests & QR Pickup',
  '/pharmacy/purchase-orders': 'Smart Purchase Orders',
  '/pharmacy/stock-reconciliation': 'Stock Reconciliation',
  '/pharmacy/dead-stock': 'Dead Stock Detection',
  '/pharmacy/predictions': 'AI Demand & Shortage Predictions',
  '/pharmacy/expiry-risk': 'Expiry Waste Reduction',
  '/pharmacy/coordination': 'Stock Coordination',
  '/pharmacy/expiry-report': 'Expiry & Loss Reports',
  '/pharmacy/profile': 'Pharmacy Profile',
  '/pharmacy/settings': 'Pharmacy Settings',
  '/pharmacy/support': 'Help & Support',
  '/pharmacy/panel-guide': 'Panel Guide & Features',
  '/admin/dashboard': 'Admin Dashboard',
  '/admin/verification': 'Pharmacy Verification',
  '/admin/licence-verification': 'Licence Verification',
  '/admin/pharmacies': 'Pharmacy Management',
  '/admin/users': 'User Management',
  '/admin/medicines': 'Medicine Catalogue Management',
  '/admin/recalls': 'Medicine Recall Management',
  '/admin/heatmap': 'Shortage Heatmap',
  '/admin/regional-supply': 'Regional Supply Analysis',
  '/admin/performance': 'Pharmacy Performance',
  '/admin/audit-logs': 'Audit Logs',
  '/admin/reports': 'Reports & Analytics',
  '/admin/support': 'Enquiry & Support Management',
  '/admin/settings': 'Admin Settings',
  '/admin/panel-guide': 'Panel Guide & Features',
};

export const Navbar = ({ sidebarOpen = false, onToggleSidebar }) => {
  const { user, role, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef(null);
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const getInitialTutorialTab = () => {
    if (role === 'pharmacy_owner') return 'pharmacy';
    if (['admin', 'state_admin', 'STATE_ADMIN'].includes(role)) return 'admin';
    return 'customer';
  };

  const ROUTE_TITLE_KEYS = {
    '/customer/dashboard': 'menu.dashboard',
    '/customer/prescription-analyzer': 'menu.prescriptionAnalyzer',
    '/search': 'menu.searchMedicines',
    '/customer/search': 'menu.searchMedicines',
    '/customer/nearby': 'menu.nearbyPharmacies',
    '/customer/medicine-details': 'menu.medicineDetails',
    '/customer/price-comparison': 'menu.priceComparison',
    '/my-requests': 'menu.pickupHolds',
    '/customer/requests': 'menu.pickupHolds',
    '/customer/history': 'menu.requestHistory',
    '/customer/notifications': 'menu.notifications',
    '/customer/profile': 'menu.profile',
    '/customer/settings': 'menu.settings',
    '/customer/support': 'menu.helpAndSupport',
    '/customer/panel-guide': 'menu.panelGuide',
    '/pharmacy/dashboard': 'menu.dashboard',
    '/pharmacy/inventory': 'menu.medicineInventory',
    '/pharmacy/add-medicine': 'menu.addNewMedicine',
    '/pharmacy/batches': 'menu.batchManagement',
    '/pharmacy/sales': 'menu.salesManagement',
    '/pharmacy/requests': 'menu.patientRequests',
    '/pharmacy/purchase-orders': 'menu.purchaseOrders',
    '/pharmacy/stock-reconciliation': 'menu.stockReconciliation',
    '/pharmacy/dead-stock': 'menu.deadStock',
    '/pharmacy/predictions': 'menu.aiDemandAndShortages',
    '/pharmacy/expiry-risk': 'menu.expiryWasteReduction',
    '/pharmacy/coordination': 'menu.stockCoordination',
    '/pharmacy/expiry-report': 'menu.expiryAndLossReports',
    '/pharmacy/profile': 'menu.pharmacyProfile',
    '/pharmacy/settings': 'menu.settings',
    '/pharmacy/support': 'menu.helpAndSupport',
    '/pharmacy/panel-guide': 'menu.panelGuide',
    '/admin/dashboard': 'menu.dashboard',
    '/admin/verification': 'menu.pharmacyVerification',
    '/admin/licence-verification': 'menu.licenceVerification',
    '/admin/pharmacies': 'menu.pharmacyManagement',
    '/admin/users': 'menu.userManagement',
    '/admin/medicines': 'menu.medicineMonitoring',
    '/admin/recalls': 'menu.medicineRecalls',
    '/admin/heatmap': 'menu.shortageHeatmap',
    '/admin/regional-supply': 'menu.regionalSupply',
    '/admin/performance': 'menu.pharmacyPerformance',
    '/admin/audit-logs': 'menu.auditLogs',
    '/admin/reports': 'menu.reportsAndAnalytics',
    '/admin/support': 'menu.enquiryManagement',
    '/admin/settings': 'menu.settings',
    '/admin/panel-guide': 'menu.panelGuide',
  };
  const fallbackTitle = ROUTE_TITLES[location.pathname] || 'PharmaPulse';
  const titleKey = ROUTE_TITLE_KEYS[location.pathname];
  const pageTitle = titleKey ? t(titleKey, fallbackTitle) : fallbackTitle;
  const profilePath =
    role === 'pharmacy_owner'
      ? '/pharmacy/profile'
      : ['admin', 'state_admin', 'STATE_ADMIN'].includes(role)
      ? '/admin/settings'
      : '/customer/profile';
  const settingsPath =
    role === 'pharmacy_owner'
      ? '/pharmacy/settings'
      : ['admin', 'state_admin', 'STATE_ADMIN'].includes(role)
      ? '/admin/settings'
      : '/customer/settings';

  return (
    <>
      <header className="h-16 bg-white border-b border-[#E5EAF0] px-3.5 sm:px-6 flex items-center justify-between sticky top-0 z-30 gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {/* Hamburger Menu Button (Visible on Desktop, Tablet, and Mobile) */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className="inline-flex items-center justify-center w-9 h-9 text-[#172B4D] bg-[#F7F9FC] hover:bg-[#EDF9F8] hover:text-[#087F8C] border border-[#E5EAF0] rounded-lg transition-colors cursor-pointer shrink-0"
            title={sidebarOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
            aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={sidebarOpen}
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* PharmaPulse Logo in Header */}
          <Link
            to="/"
            className={`flex items-center shrink-0 ${sidebarOpen ? 'lg:hidden' : ''}`}
            data-navbar-logo="true"
          >
            <Logo size="sm" showText={true} textClass="text-[#172B4D] hidden sm:inline" pulseColor="text-[#087F8C]" isNavbarLogo={true} />
          </Link>

          {/* Breadcrumb / Page Title */}
          <div className="min-w-0 border-l border-[#E5EAF0] pl-2.5 sm:pl-3">
            <p className="text-[14px] sm:text-[15px] font-bold text-[#172B4D] truncate">
              {pageTitle}
            </p>
          </div>

          {role === 'pharmacy_owner' && user?.pharmacy && user.pharmacy.status !== 'approved' && user.pharmacy.status !== 'verified' && (
            <div className="hidden xl:flex items-center gap-1.5 bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] text-xs px-2.5 py-1 rounded-lg font-medium shrink-0">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>
                Status: <strong>{String(user.pharmacy.status || 'pending').replace(/_/g, ' ').toUpperCase()}</strong>
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 bg-[#F7F9FC] hover:bg-[#EDF9F8] text-[#172B4D] border border-[#E5EAF0] rounded-lg text-[12px] font-semibold transition-colors cursor-pointer"
            title="Open Video Tutorials"
          >
            <Film className="w-3.5 h-3.5 text-[#087F8C]" />
            <span>Tutorials</span>
          </button>

          <LanguageSelector variant="light" compact={true} />

          <button
            type="button"
            onClick={toggleTheme}
            className="w-9 h-9 inline-flex items-center justify-center text-[#697586] hover:text-[#172B4D] hover:bg-[#F7F9FC] rounded-lg transition-colors cursor-pointer"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative w-9 h-9 inline-flex items-center justify-center text-[#697586] hover:text-[#172B4D] hover:bg-[#F7F9FC] rounded-lg transition-colors cursor-pointer"
            title={t('notifications', 'Notifications')}
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-[#DC2626] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Profile Dropdown */}
          <div className="relative pl-1.5 sm:pl-2 border-l border-[#E5EAF0]" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              className="flex items-center gap-2 p-1 rounded-lg hover:bg-[#F7F9FC] transition-colors cursor-pointer"
              aria-label="Account menu"
            >
              <div className="w-8 h-8 rounded-lg bg-[#087F8C] text-white font-bold flex items-center justify-center text-xs shrink-0">
                {user?.full_name?.charAt(0)?.toUpperCase() || 'P'}
              </div>
              <div className="hidden md:block text-left text-xs">
                <p className="font-semibold text-[#172B4D] leading-tight max-w-[120px] truncate">
                  {user?.full_name}
                </p>
                <p className="text-[10px] text-[#697586] capitalize">
                  {user?.role?.replace('_', ' ')}
                </p>
              </div>
              <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-[#697586]" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white border border-[#E5EAF0] rounded-xl shadow-lg py-1.5 z-50">
                <div className="px-3.5 py-2 border-b border-[#E5EAF0]">
                  <p className="text-[13px] font-semibold text-[#172B4D] truncate">{user?.full_name}</p>
                  <p className="text-[11px] text-[#697586] truncate">{user?.email}</p>
                </div>
                <Link
                  to={profilePath}
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-[13px] text-[#202938] hover:bg-[#F7F9FC]"
                >
                  <UserIcon className="w-4 h-4 text-[#087F8C]" />
                  <span>Profile</span>
                </Link>
                <Link
                  to={settingsPath}
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-[13px] text-[#202938] hover:bg-[#F7F9FC]"
                >
                  <Settings className="w-4 h-4 text-[#697586]" />
                  <span>Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2 text-[13px] text-[#B91C1C] hover:bg-[#FEE2E2]/60 text-left cursor-pointer border-t border-[#E5EAF0] mt-1 pt-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t('signOut', 'Log Out')}</span>
                </button>
              </div>
            )}
          </div>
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
