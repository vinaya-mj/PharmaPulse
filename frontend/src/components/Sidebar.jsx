import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Search,
  MapPin,
  ClipboardList,
  History,
  Bell,
  User,
  Settings,
  LogOut,
  Package,
  PlusCircle,
  Layers,
  ShoppingCart,
  Clock,
  TrendingUp,
  ArrowRightLeft,
  FileCheck,
  Building2,
  ShieldCheck,
  Database,
  BarChart3,
  FileText,
  X,
  Film,
  ShieldAlert,
  ClipboardCheck,
  Archive,
  Stethoscope,
  QrCode,
  Pill,
  DollarSign,
  Bot,
  LifeBuoy,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo } from './Logo';
import { StatusBadge } from './StatusBadge';
import { TutorialModal } from './TutorialModal';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user, role, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [tutorialOpen, setTutorialOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleLogout = () => {
    onClose();
    logout();
    navigate('/login');
  };

  const getRoleMenuItems = () => {
    if (role === 'customer') {
      return [
        { to: '/customer/dashboard', label: t('menu.dashboard', 'Dashboard'), icon: LayoutDashboard, iconColor: 'text-[#087F8C]' },
        { to: '/customer/prescription-analyzer', label: t('menu.prescriptionAnalyzer', 'Prescription Analyzer'), icon: Stethoscope, iconColor: 'text-emerald-600' },
        { to: '/search', label: t('menu.searchMedicines', 'Search Medicines'), icon: Search, iconColor: 'text-blue-600' },
        { to: '/customer/nearby', label: t('menu.nearbyPharmacies', 'Nearby Pharmacies'), icon: MapPin, iconColor: 'text-[#087F8C]' },
        { to: '/customer/medicine-details', label: t('menu.medicineDetails', 'Medicine Details'), icon: Pill, iconColor: 'text-violet-600' },
        { to: '/customer/price-comparison', label: t('menu.priceComparison', 'Price Comparison'), icon: DollarSign, iconColor: 'text-amber-600' },
        { to: '/my-requests', label: t('menu.pickupHolds', 'Pickup Holds & QR Codes'), icon: QrCode, iconColor: 'text-blue-600' },
        { to: '/customer/history', label: t('menu.requestHistory', 'Medicine Request History'), icon: History, iconColor: 'text-slate-600' },
        { to: '/customer/notifications', label: t('menu.notifications', 'Notifications'), icon: Bell, iconColor: 'text-amber-600' },
        { to: '/customer/profile', label: t('menu.profile', 'Profile'), icon: User, iconColor: 'text-[#087F8C]' },
        { to: '/customer/settings', label: t('menu.settings', 'Settings'), icon: Settings, iconColor: 'text-slate-600' },
        { to: '/customer/support', label: t('menu.helpAndSupport', 'Help & Support'), icon: LifeBuoy, iconColor: 'text-emerald-600' },
        { to: '/customer/panel-guide', label: t('menu.panelGuide', 'Panel Guide & Features'), icon: BookOpen, iconColor: 'text-[#087F8C]' },
        { action: 'ai-assistant', label: t('menu.customerAiAssistant', 'Customer AI Assistant'), icon: Bot, iconColor: 'text-violet-600' },
        { action: 'tutorial', label: t('menu.platformTutorials', 'Platform Video Tutorials'), icon: Film, iconColor: 'text-blue-600' },
      ];
    }

    if (role === 'pharmacy_owner') {
      return [
        { to: '/pharmacy/dashboard', label: t('menu.dashboard', 'Dashboard'), icon: LayoutDashboard, iconColor: 'text-[#087F8C]' },
        { to: '/pharmacy/inventory', label: t('menu.medicineInventory', 'Medicine Inventory'), icon: Package, iconColor: 'text-blue-600' },
        { to: '/pharmacy/add-medicine', label: t('menu.addNewMedicine', 'Add New Medicine & Batch'), icon: PlusCircle, iconColor: 'text-emerald-600' },
        { to: '/pharmacy/batches', label: t('menu.batchManagement', 'Batch Management'), icon: Layers, iconColor: 'text-violet-600' },
        { to: '/pharmacy/sales', label: t('menu.salesManagement', 'Sales Management'), icon: DollarSign, iconColor: 'text-emerald-600' },
        { to: '/pharmacy/requests', label: t('menu.patientRequests', 'Patient Requests & QR Pickup'), icon: ClipboardList, iconColor: 'text-blue-600' },
        { to: '/pharmacy/purchase-orders', label: t('menu.smartPurchaseOrders', 'Smart Purchase Orders'), icon: ShoppingCart, iconColor: 'text-amber-600' },
        { to: '/pharmacy/stock-reconciliation', label: t('menu.stockReconciliation', 'Stock Reconciliation'), icon: ClipboardCheck, iconColor: 'text-[#087F8C]' },
        { to: '/pharmacy/dead-stock', label: t('menu.deadStockDetection', 'Dead Stock Detection'), icon: Archive, iconColor: 'text-amber-600' },
        { to: '/pharmacy/predictions', label: t('menu.aiDemandAndShortages', 'AI Demand & Shortage Predictions'), icon: TrendingUp, iconColor: 'text-violet-600' },
        { to: '/pharmacy/expiry-risk', label: t('menu.expiryWasteReduction', 'Expiry Waste Reduction'), icon: Clock, iconColor: 'text-amber-600' },
        { to: '/pharmacy/coordination', label: t('menu.stockCoordination', 'Stock Coordination'), icon: ArrowRightLeft, iconColor: 'text-blue-600' },
        { to: '/pharmacy/expiry-report', label: t('menu.expiryAndLossReports', 'Expiry & Loss Reports'), icon: FileCheck, iconColor: 'text-emerald-600' },
        { to: '/pharmacy/profile', label: t('menu.pharmacyProfile', 'Pharmacy Profile'), icon: Building2, iconColor: 'text-[#087F8C]' },
        { to: '/pharmacy/settings', label: t('menu.settings', 'Settings'), icon: Settings, iconColor: 'text-slate-600' },
        { to: '/pharmacy/support', label: t('menu.helpAndSupport', 'Help & Support'), icon: LifeBuoy, iconColor: 'text-emerald-600' },
        { to: '/pharmacy/panel-guide', label: t('menu.panelGuide', 'Panel Guide & Features'), icon: BookOpen, iconColor: 'text-[#087F8C]' },
        { action: 'ai-assistant', label: t('menu.pharmacyAiAssistant', 'Pharmacy AI Assistant'), icon: Bot, iconColor: 'text-violet-600' },
        { action: 'tutorial', label: t('menu.platformTutorials', 'Platform Video Tutorials'), icon: Film, iconColor: 'text-blue-600' },
      ];
    }

    if (['admin', 'state_admin', 'STATE_ADMIN'].includes(role)) {
      return [
        { to: '/admin/dashboard', label: t('menu.dashboard', 'Dashboard'), icon: LayoutDashboard, iconColor: 'text-[#087F8C]' },
        { to: '/admin/verification', label: t('menu.pharmacyVerification', 'Pharmacy Verification'), icon: ShieldCheck, iconColor: 'text-emerald-600' },
        { to: '/admin/licence-verification', label: t('menu.licenceVerification', 'Licence Verification'), icon: FileText, iconColor: 'text-blue-600' },
        { to: '/admin/pharmacies', label: t('menu.pharmacyManagement', 'Pharmacy Management'), icon: Building2, iconColor: 'text-[#087F8C]' },
        { to: '/admin/users', label: t('menu.userManagement', 'User Management'), icon: User, iconColor: 'text-violet-600' },
        { to: '/admin/medicines', label: t('menu.medicineMonitoring', 'Medicine Catalogue Management'), icon: Database, iconColor: 'text-blue-600' },
        { to: '/admin/recalls', label: t('menu.medicineRecalls', 'Medicine Recall Management'), icon: ShieldAlert, iconColor: 'text-amber-600' },
        { to: '/admin/heatmap', label: t('menu.shortageHeatmap', 'Shortage Heatmap'), icon: MapPin, iconColor: 'text-[#087F8C]' },
        { to: '/admin/regional-supply', label: t('menu.regionalSupply', 'Regional Supply Analysis'), icon: BarChart3, iconColor: 'text-blue-600' },
        { to: '/admin/performance', label: t('menu.pharmacyPerformance', 'Pharmacy Performance'), icon: TrendingUp, iconColor: 'text-emerald-600' },
        { to: '/admin/audit-logs', label: t('menu.auditLogs', 'Audit Logs'), icon: History, iconColor: 'text-slate-600' },
        { to: '/admin/reports', label: t('menu.reportsAndAnalytics', 'Reports & Analytics'), icon: FileCheck, iconColor: 'text-emerald-600' },
        { to: '/admin/support', label: t('menu.enquiryManagement', 'Enquiry & Support Management'), icon: LifeBuoy, iconColor: 'text-[#087F8C]' },
        { to: '/admin/settings', label: t('menu.settings', 'Settings'), icon: Settings, iconColor: 'text-slate-600' },
        { to: '/admin/panel-guide', label: t('menu.panelGuide', 'Panel Guide & Features'), icon: BookOpen, iconColor: 'text-[#087F8C]' },
        { action: 'ai-assistant', label: t('menu.adminAiAssistant', 'Admin AI Assistant'), icon: Bot, iconColor: 'text-violet-600' },
      ];
    }

    return [];
  };

  const menuItems = getRoleMenuItems();
  const portalLabel =
    role === 'pharmacy_owner'
      ? 'Pharmacy Portal'
      : ['admin', 'state_admin', 'STATE_ADMIN'].includes(role)
      ? 'State Admin Portal'
      : 'Customer Portal';

  return (
    <>
      {/* Mobile/Tablet Backdrop Overlay */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-[#172B4D]/40 backdrop-blur-xs transition-opacity duration-200 lg:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!isOpen}
      />

      {/* Light-White Collapsible Sidebar (256px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 max-w-[85vw] bg-white text-[#202938] flex flex-col border-r border-[#E5EAF0] shadow-lg lg:shadow-sm transform transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Sidebar Navigation"
        aria-hidden={!isOpen}
      >
        {/* Top Branding */}
        <div className="h-16 px-4 border-b border-[#E5EAF0] flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <Logo size="sm" showText={true} textClass="text-[#172B4D]" pulseColor="text-[#087F8C]" isNavbarLogo={true} />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#697586] hover:text-[#172B4D] hover:bg-[#F7F9FC] transition-colors cursor-pointer"
            title="Close Menu"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Portal Role & Store Pill */}
        <div className="px-4 py-3 border-b border-[#E5EAF0] bg-[#FAFCFF]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#697586]">{t('ui.workspace', 'Workspace')}</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DDF5EE] text-[#066671] border border-[#B5E8DD]">
              {portalLabel}
            </span>
          </div>

          {role === 'pharmacy_owner' && user?.pharmacy && (
            <div className="mt-2 pt-2 border-t border-[#E5EAF0] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[12px] font-bold text-[#172B4D] truncate">{user.pharmacy.name}</p>
                <p className="text-[10px] font-mono text-[#697586] truncate">
                  DL: {user.pharmacy.drug_license_no}
                </p>
              </div>
              <StatusBadge status={user.pharmacy.status} size="xs" />
            </div>
          )}
        </div>

        {/* Scrollable Navigation Links */}
        <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
          <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#697586]">
            {t('ui.navigation', 'Navigation')}
          </div>

          {menuItems.map((item) => {
            const Icon = item.icon;
            if (item.action === 'tutorial') {
              return (
                <button
                  key="tutorial-action"
                  type="button"
                  onClick={() => {
                    onClose();
                    setTutorialOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#202938] hover:bg-[#F7F9FC] hover:text-[#172B4D] transition-colors cursor-pointer text-left"
                >
                  <Icon className={`w-4 h-4 shrink-0 ${item.iconColor || 'text-[#087F8C]'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            }
            if (item.action === 'ai-assistant') {
              return (
                <button
                  key="ai-assistant-action"
                  type="button"
                  onClick={() => {
                    onClose();
                    window.dispatchEvent(new CustomEvent('open-chatbot'));
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium text-[#202938] hover:bg-[#F7F9FC] hover:text-[#172B4D] transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${item.iconColor || 'text-violet-600'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#DDF5EE] text-[#066671] shrink-0">
                    AI
                  </span>
                </button>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                    isActive
                      ? 'bg-[#EDF9F8] text-[#087F8C] font-semibold border border-[#B5E8DD]'
                      : 'text-[#202938] font-medium hover:bg-[#F7F9FC] hover:text-[#172B4D] border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#087F8C]' : item.iconColor || 'text-[#697586]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer Account & Tagline */}
        <div className="p-3.5 border-t border-[#E5EAF0] bg-[#FAFCFF] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[#172B4D] truncate">{user?.full_name}</p>
              <p className="text-[11px] text-[#697586] truncate">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 text-[#697586] hover:text-[#B91C1C] hover:bg-[#FEE2E2] rounded-lg transition-colors shrink-0 cursor-pointer"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10px] text-[#697586] leading-tight">
            PharmaPulse Healthcare Platform
          </p>
        </div>
      </aside>

      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        initialTab={
          role === 'pharmacy_owner'
            ? 'pharmacy'
            : ['admin', 'state_admin', 'STATE_ADMIN'].includes(role)
            ? 'admin'
            : 'customer'
        }
      />
    </>
  );
};
