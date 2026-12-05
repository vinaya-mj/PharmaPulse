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
  AlertTriangle,
  Clock,
  TrendingUp,
  ArrowRightLeft,
  FileCheck,
  Building2,
  Users,
  ShieldCheck,
  Database,
  BarChart3,
  FileText,
  X,
  Film,
  ChevronRight,
  ShieldAlert,
  ClipboardCheck,
  Archive,
  Brain,
  Stethoscope,
  QrCode,
  Pill,
  DollarSign,
  Bot,
  LifeBuoy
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

  // Close drawer on Escape key press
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

  // Build role-specific menu items as explicitly requested
  const getRoleMenuItems = () => {
    if (role === 'customer') {
      return [
        { to: '/customer/dashboard', label: t('menu.dashboard', 'Dashboard'), icon: LayoutDashboard },
        { to: '/customer/prescription-analyzer', label: t('menu.prescriptionAnalyzer', 'Prescription Analyzer'), icon: Stethoscope },
        { to: '/search', label: t('menu.searchMedicines', 'Search Medicines'), icon: Search },
        { to: '/customer/nearby', label: t('menu.nearbyPharmacies', 'Nearby Pharmacies'), icon: MapPin },
        { to: '/customer/medicine-details', label: t('menu.medicineDetails', 'Medicine Details'), icon: Pill },
        { to: '/customer/price-comparison', label: t('menu.priceComparison', 'Price Comparison'), icon: DollarSign },
        { to: '/my-requests', label: t('menu.pickupHolds', 'Pickup Holds & QR Codes'), icon: QrCode },
        { to: '/customer/history', label: t('menu.requestHistory', 'Medicine Request History'), icon: History },
        { to: '/customer/notifications', label: t('menu.notifications', 'Notifications'), icon: Bell },
        { to: '/customer/profile', label: t('menu.profile', 'Profile'), icon: User },
        { to: '/customer/settings', label: t('menu.settings', 'Settings'), icon: Settings },
        { to: '/customer/support', label: t('menu.helpAndSupport', 'Help & Support'), icon: LifeBuoy },
        { action: 'ai-assistant', label: t('menu.customerAiAssistant', 'Customer AI Assistant'), icon: Bot },
        { action: 'tutorial', label: t('menu.platformTutorials', 'Platform Video Tutorials'), icon: Film },
      ];
    }

    if (role === 'pharmacy_owner') {
      return [
        { to: '/pharmacy/dashboard', label: t('menu.dashboard', 'Dashboard'), icon: LayoutDashboard },
        { to: '/pharmacy/inventory', label: t('menu.medicineInventory', 'Medicine Inventory'), icon: Package },
        { to: '/pharmacy/add-medicine', label: t('menu.addNewMedicine', 'Add New Medicine & Batch'), icon: PlusCircle },
        { to: '/pharmacy/batches', label: t('menu.batchManagement', 'Batch Management'), icon: Layers },
        { to: '/pharmacy/sales', label: t('menu.salesManagement', 'Sales Management'), icon: DollarSign },
        { to: '/pharmacy/requests', label: t('menu.patientRequests', 'Patient Requests & QR Pickup'), icon: ClipboardList },
        { to: '/pharmacy/purchase-orders', label: t('menu.smartPurchaseOrders', 'Smart Purchase Orders'), icon: ShoppingCart },
        { to: '/pharmacy/stock-reconciliation', label: t('menu.stockReconciliation', 'Stock Reconciliation'), icon: ClipboardCheck },
        { to: '/pharmacy/dead-stock', label: t('menu.deadStockDetection', 'Dead Stock Detection'), icon: Archive },
        { to: '/pharmacy/predictions', label: t('menu.aiDemandAndShortages', 'AI Demand & Shortage Predictions'), icon: TrendingUp },
        { to: '/pharmacy/expiry-risk', label: t('menu.expiryWasteReduction', 'Expiry Waste Reduction'), icon: Clock },
        { to: '/pharmacy/coordination', label: t('menu.stockCoordination', 'Stock Coordination'), icon: ArrowRightLeft },
        { to: '/pharmacy/expiry-report', label: t('menu.expiryAndLossReports', 'Expiry & Loss Reports'), icon: FileCheck },
        { to: '/pharmacy/profile', label: t('menu.pharmacyProfile', 'Pharmacy Profile'), icon: Building2 },
        { to: '/pharmacy/settings', label: t('menu.settings', 'Settings'), icon: Settings },
        { to: '/pharmacy/support', label: t('menu.helpAndSupport', 'Help & Support'), icon: LifeBuoy },
        { action: 'ai-assistant', label: t('menu.pharmacyAiAssistant', 'Pharmacy AI Assistant'), icon: Bot },
        { action: 'tutorial', label: t('menu.platformTutorials', 'Platform Video Tutorials'), icon: Film },
      ];
    }

    if (['admin', 'state_admin', 'STATE_ADMIN'].includes(role)) {
      return [
        { to: '/admin/dashboard', label: t('menu.dashboard', 'Dashboard'), icon: LayoutDashboard },
        { to: '/admin/verification', label: t('menu.pharmacyVerification', 'Pharmacy Verification'), icon: ShieldCheck },
        { to: '/admin/licence-verification', label: t('menu.licenceVerification', 'Licence Verification'), icon: FileText },
        { to: '/admin/pharmacies', label: t('menu.pharmacyManagement', 'Pharmacy Management'), icon: Building2 },
        { to: '/admin/users', label: t('menu.userManagement', 'User Management'), icon: User },
        { to: '/admin/medicines', label: t('menu.medicineMonitoring', 'Medicine Catalogue Management'), icon: Database },
        { to: '/admin/recalls', label: t('menu.medicineRecalls', 'Medicine Recall Management'), icon: ShieldAlert },
        { to: '/admin/heatmap', label: t('menu.shortageHeatmap', 'Shortage Heatmap'), icon: MapPin },
        { to: '/admin/regional-supply', label: t('menu.regionalSupply', 'Regional Supply Analysis'), icon: BarChart3 },
        { to: '/admin/performance', label: t('menu.pharmacyPerformance', 'Pharmacy Performance'), icon: TrendingUp },
        { to: '/admin/audit-logs', label: t('menu.auditLogs', 'Audit Logs'), icon: History },
        { to: '/admin/reports', label: t('menu.reportsAndAnalytics', 'Reports & Analytics'), icon: FileCheck },
        { to: '/admin/support', label: t('menu.enquiryManagement', 'Enquiry & Support Management'), icon: LifeBuoy },
        { to: '/admin/settings', label: t('menu.settings', 'Settings'), icon: Settings },
        { action: 'ai-assistant', label: t('menu.adminAiAssistant', 'Admin AI Assistant'), icon: Bot },
      ];
    }

    return [];
  };

  const menuItems = getRoleMenuItems();

  return (
    <>
      {/* Backdrop Overlay for all screen sizes */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-xs transition-opacity duration-300 ease-in-out ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!isOpen}
      />

      {/* Navigation Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] bg-navy-950 text-slate-200 flex flex-col shadow-2xl border-r border-navy-800/80 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        role="dialog"
        aria-label="Navigation Menu"
      >
        {/* Top Header Branding & Close Button */}
        <div className="p-5 border-b border-navy-850 flex items-center justify-between bg-navy-900/50">
          <Logo size="md" showText={true} textClass="text-white" pulseColor="text-emerald-400" />
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-navy-800 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500"
            title="Close Menu (Esc)"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Pill Banner */}
        <div className="px-5 py-3.5 border-b border-navy-850 bg-navy-900/30">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Logged in portal:</span>
            <span className="font-extrabold uppercase text-[10px] tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              {role ? t(`roles.${role}`, role.replace('_', ' ')) : 'Guest'}
            </span>
          </div>

          {/* If Pharmacy Owner, show store info & verification status */}
          {role === 'pharmacy_owner' && user?.pharmacy && (
            <div className="mt-2.5 pt-2 border-t border-navy-800/60 flex items-center justify-between text-xs">
              <div className="truncate pr-2">
                <p className="font-bold text-white truncate">{user.pharmacy.name}</p>
                <p className="text-[10px] font-mono text-slate-400 truncate">DL: {user.pharmacy.drug_license_no}</p>
              </div>
              <StatusBadge status={user.pharmacy.status} size="xs" />
            </div>
          )}
        </div>

        {/* Navigation Items (Scrollable List) */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-extrabold tracking-widest text-slate-400 uppercase">
            {role ? role.replace('_', ' ') : 'Portal'} Navigation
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
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 group text-slate-300 hover:text-white hover:bg-navy-900 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-3 truncate">
                    <Icon className="w-4 h-4 flex-shrink-0 transition-transform group-hover:scale-110 text-emerald-400" />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 transition-opacity" />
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
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 group text-slate-300 hover:text-white hover:bg-navy-900 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-3 truncate">
                    <Icon className="w-4 h-4 flex-shrink-0 transition-transform group-hover:scale-110 text-emerald-400" />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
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
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 group ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                      : 'text-slate-300 hover:text-white hover:bg-navy-900'
                  }`
                }
              >
                <div className="flex items-center gap-3 truncate">
                  <Icon className="w-4 h-4 flex-shrink-0 transition-transform group-hover:scale-110" />
                  <span className="truncate">{item.label}</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 transition-opacity" />
              </NavLink>
            );
          })}
        </nav>

        {/* Footer User Info & Logout Button */}
        <div className="p-4 border-t border-navy-850 bg-navy-900/60 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <div className="truncate pr-2">
              <p className="font-bold text-white truncate">{user?.full_name}</p>
              <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-rose-400 hover:text-white hover:bg-rose-600 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-bold"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-500 font-medium">
            PharmaPulse • Healthcare AI Platform
          </p>
        </div>
      </aside>

      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        initialTab={role === 'pharmacy_owner' ? 'pharmacy' : ['admin', 'state_admin', 'STATE_ADMIN'].includes(role) ? 'admin' : 'customer'}
      />
    </>
  );
};
