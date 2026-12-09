import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck,
  FileText,
  History,
  Info,
  Layers,
  LayoutDashboard,
  MapPin,
  Package,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PANEL_GUIDES = {
  customer: {
    badge: 'Customer Panel Guide',
    title: 'Customer Panel Guide & Features',
    aboutTitle: 'About Customer Panel',
    aboutDescription:
      'The Customer Panel helps patients and the public search for medicines across verified nearby pharmacies, compare prices, check real-time batch availability, submit availability requests, and manage account preferences securely.',
    dashboardRoute: '/customer/dashboard',
    accentBg: 'bg-teal-50 border-teal-200 text-[#087F8C]',
    features: [
      {
        id: 'medicine-search',
        name: 'Medicine Search',
        icon: Search,
        iconBg: 'bg-teal-50 text-[#087F8C]',
        description:
          'Search for medicines by generic name, brand name, or strength and check their availability in registered pharmacies.',
        howToUse: [
          'Open Medicine Search from the left sidebar or dashboard quick bar.',
          'Enter the medicine name, brand, or active ingredient in the search box.',
          'Apply city or distance filters if you want nearby results first.',
        ],
        outcome:
          'Displays matching medicines with verified pharmacy listings, stock status, and unit pricing.',
        route: '/customer/search',
        ctaLabel: 'Open Medicine Search',
      },
      {
        id: 'medicine-availability',
        name: 'Medicine Availability',
        icon: MapPin,
        iconBg: 'bg-emerald-50 text-emerald-600',
        description:
          'Check real-time stock status (In Stock, Low Stock, or Out of Stock) across approved pharmacies before visiting.',
        howToUse: [
          'Search for your required medicine in Medicine Search.',
          'Review the availability badge and remaining stock indicator next to each pharmacy.',
          'Check pharmacy address and contact details for pickup.',
        ],
        outcome:
          'Shows live inventory synced from approved pharmacies, excluding recalled or expired batches.',
        route: '/customer/search',
        ctaLabel: 'Check Availability',
      },
      {
        id: 'medicine-details',
        name: 'Medicine Details',
        icon: FileText,
        iconBg: 'bg-blue-50 text-blue-600',
        description:
          'View essential formulation details, strength, manufacturer, storage requirements, and prescription classification.',
        howToUse: [
          'Click on any medicine card or row in the search results.',
          'Inspect the dosage strength, generic composition, and regulatory notes.',
          'Review whether a valid doctor prescription is required.',
        ],
        outcome:
          'Opens a detailed medicine breakdown so you can verify the exact strength and formulation.',
        route: '/customer/medicine-details',
        ctaLabel: 'Explore Medicines',
      },
      {
        id: 'price-comparison',
        name: 'Price Comparison',
        icon: Scale,
        iconBg: 'bg-violet-50 text-violet-600',
        description:
          'Compare medicine prices across multiple verified pharmacies side by side to find affordable options.',
        howToUse: [
          'Search for a medicine available in multiple pharmacies.',
          'Sort or compare the listed unit price and pack price across stores.',
          'Select the pharmacy that best matches your budget and location.',
        ],
        outcome:
          'Highlights transparent pricing across participating pharmacies with no hidden markups.',
        route: '/customer/price-comparison',
        ctaLabel: 'Compare Prices',
      },
      {
        id: 'availability-requests',
        name: 'Medicine Availability Requests',
        icon: ShoppingBag,
        iconBg: 'bg-amber-50 text-amber-600',
        description:
          'Submit a reservation or availability request when you want a pharmacy to confirm and hold stock for pickup.',
        howToUse: [
          'Select an available medicine and pharmacy from search results.',
          'Specify the required quantity and submit your request.',
          'Wait for the pharmacy owner to confirm stock readiness.',
        ],
        outcome:
          'Creates a tracked request and notifies the pharmacy so you receive confirmation before travelling.',
        route: '/customer/requests',
        ctaLabel: 'View My Requests',
      },
      {
        id: 'request-history',
        name: 'Request History',
        icon: History,
        iconBg: 'bg-sky-50 text-sky-600',
        description:
          'Track all past and active medicine availability requests along with their live approval or pickup status.',
        howToUse: [
          'Navigate to My Requests from the sidebar.',
          'Filter or scroll through Pending, Confirmed, Completed, or Cancelled requests.',
          'Open any entry to review pharmacy notes and timestamps.',
        ],
        outcome:
          'Shows a chronological record of every request and its current fulfillment state.',
        route: '/customer/history',
        ctaLabel: 'Open Request History',
      },
      {
        id: 'customer-notifications',
        name: 'Notifications',
        icon: Bell,
        iconBg: 'bg-rose-50 text-rose-600',
        description:
          'Stay updated with medicine availability confirmations, recall safety alerts, and support ticket replies.',
        howToUse: [
          'Click Notifications in the sidebar or the bell icon in the top bar.',
          'Review unread alerts regarding your requests or medicine recalls.',
          'Click Mark as Read once reviewed.',
        ],
        outcome:
          'Keeps you informed in real time without needing to manually refresh request pages.',
        route: '/customer/notifications',
        ctaLabel: 'Open Notifications',
      },
      {
        id: 'customer-settings',
        name: 'Profile and Account Settings',
        icon: Settings,
        iconBg: 'bg-slate-100 text-slate-700',
        description:
          'Manage your personal profile, password security, notification preferences, language, and privacy controls.',
        howToUse: [
          'Open Settings from the sidebar menu.',
          'Switch between Profile, Security, Notifications, Preferences, and Privacy tabs.',
          'Update your details and click Save Changes.',
        ],
        outcome:
          'Saves your preferences securely to your account and applies them across sessions.',
        route: '/customer/settings',
        ctaLabel: 'Open Account Settings',
      },
    ],
  },
  pharmacy_owner: {
    badge: 'Pharmacy Owner Panel Guide',
    title: 'Pharmacy Owner Panel Guide & Features',
    aboutTitle: 'About Pharmacy Owner Panel',
    aboutDescription:
      'The Pharmacy Owner Panel is an operational workspace for licensed pharmacies to manage medicine inventory, track batch-level expiry dates, monitor low stock, record sales, fulfill customer requests, and act on shortage predictions.',
    dashboardRoute: '/pharmacy/dashboard',
    accentBg: 'bg-teal-50 border-teal-200 text-[#087F8C]',
    features: [
      {
        id: 'pharmacy-dashboard',
        name: 'Pharmacy Dashboard',
        icon: LayoutDashboard,
        iconBg: 'bg-teal-50 text-[#087F8C]',
        description:
          'View a real-time summary of total medicines, stock levels, expiring batches, pending requests, and AI shortage alerts.',
        howToUse: [
          'Open Dashboard from the top of the sidebar.',
          'Review KPI cards for inventory health, low-stock items, and expiry warnings.',
          'Click any alert card to jump directly to the affected inventory or batch.',
        ],
        outcome:
          'Gives you an instant operational snapshot of your pharmacy stock and daily priorities.',
        route: '/pharmacy/dashboard',
        ctaLabel: 'Go to Dashboard',
      },
      {
        id: 'medicine-inventory',
        name: 'Medicine Inventory',
        icon: Package,
        iconBg: 'bg-blue-50 text-blue-600',
        description:
          'Add, update, and organize medicines in your pharmacy catalog with pricing and reorder thresholds.',
        howToUse: [
          'Open Inventory Management from the sidebar.',
          'Click Add Medicine to add items from the Central Medicine Catalog.',
          'Update unit prices, reorder levels, or stock quantities as needed.',
        ],
        outcome:
          'Synchronizes your live stock with the Customer Panel so patients see accurate availability.',
        route: '/pharmacy/inventory',
        ctaLabel: 'Open Inventory',
      },
      {
        id: 'batch-management',
        name: 'Medicine Batch Management',
        icon: Layers,
        iconBg: 'bg-violet-50 text-violet-600',
        description:
          'Track individual medicine batches with batch numbers, manufacturing dates, expiry dates, and remaining quantities.',
        howToUse: [
          'Navigate to Batch Management in the sidebar.',
          'Select a medicine and add a new batch with its batch number and expiry date.',
          'Monitor active, near-expiry, or recalled batches separately.',
        ],
        outcome:
          'Ensures FEFO (First-Expired, First-Out) dispensing and isolates recalled batches immediately.',
        route: '/pharmacy/batches',
        ctaLabel: 'Manage Batches',
      },
      {
        id: 'expiry-tracking',
        name: 'Expiry Tracking',
        icon: Clock,
        iconBg: 'bg-amber-50 text-amber-600',
        description:
          'Identify batches approaching expiry within 30, 60, or 90 days to reduce medicine waste and financial loss.',
        howToUse: [
          'Open Expiry Alerts from the sidebar.',
          'Filter batches by urgency window (Critical, Warning, Upcoming).',
          'Prioritize clearance or return-to-supplier actions before expiry.',
        ],
        outcome:
          'Highlights at-risk batches early so you can prevent expired stock from reaching customers.',
        route: '/pharmacy/expiry-risk',
        ctaLabel: 'View Expiry Alerts',
      },
      {
        id: 'low-stock-monitoring',
        name: 'Low Stock Monitoring',
        icon: AlertTriangle,
        iconBg: 'bg-rose-50 text-rose-600',
        description:
          'Detect medicines falling below safe reorder thresholds and combine with AI demand forecasts.',
        howToUse: [
          'Open Low Stock Alerts from the sidebar.',
          'Review medicines flagged as Low Stock or Out of Stock.',
          'Restock affected batches and update quantities in Inventory.',
        ],
        outcome:
          'Prevents sudden stockouts of essential medicines and keeps your store reliable for patients.',
        route: '/pharmacy/low-stock',
        ctaLabel: 'Check Low Stock',
      },
      {
        id: 'medicine-sales',
        name: 'Medicine Sales',
        icon: TrendingUp,
        iconBg: 'bg-emerald-50 text-emerald-600',
        description:
          'Record daily medicine sales and automatically deduct sold units from the corresponding batch stock.',
        howToUse: [
          'Go to Sales Management from the sidebar.',
          'Select the medicine, batch, and quantity dispensed.',
          'Submit the sale entry to update inventory and sales logs.',
        ],
        outcome:
          'Updates stock counts in real time and feeds historical consumption data into shortage predictions.',
        route: '/pharmacy/sales',
        ctaLabel: 'Open Sales',
      },
      {
        id: 'customer-requests-pharmacy',
        name: 'Customer Requests',
        icon: ShoppingBag,
        iconBg: 'bg-sky-50 text-sky-600',
        description:
          'Review incoming patient availability and reservation requests and confirm or decline stock holds.',
        howToUse: [
          'Open Customer Requests in the sidebar.',
          'Inspect the requested medicine, quantity, and customer details.',
          'Click Confirm or Mark Ready to notify the customer.',
        ],
        outcome:
          'Sends an instant status update and notification to the customer.',
        route: '/pharmacy/requests',
        ctaLabel: 'View Customer Requests',
      },
      {
        id: 'pharmacy-reports',
        name: 'Reports & Insights',
        icon: BarChart3,
        iconBg: 'bg-indigo-50 text-indigo-600',
        description:
          'Analyze AI shortage predictions, waste reduction savings, sales trends, and batch turnover reports.',
        howToUse: [
          'Open Reports & Analytics from the sidebar.',
          'Review AI demand forecasts and expiry waste metrics.',
          'Export or review summaries for purchasing decisions.',
        ],
        outcome:
          'Provides actionable insights to optimize stock levels and reduce expiry waste.',
        route: '/pharmacy/predictions',
        ctaLabel: 'View Reports',
      },
      {
        id: 'pharmacy-settings',
        name: 'Pharmacy Profile & Settings',
        icon: Settings,
        iconBg: 'bg-slate-100 text-slate-700',
        description:
          'Manage store contact details, operating hours, verified drug licence status, security, and alert preferences.',
        howToUse: [
          'Open Settings from the sidebar.',
          'Update your pharmacy profile, notification thresholds, or password.',
          'Click Save Changes to persist your configuration.',
        ],
        outcome:
          'Updates your store settings while keeping verified drug licence records protected.',
        route: '/pharmacy/settings',
        ctaLabel: 'Open Pharmacy Settings',
      },
    ],
  },
  admin: {
    badge: 'State Admin Panel Guide',
    title: 'Admin Panel Guide & Features',
    aboutTitle: 'About Admin Panel',
    aboutDescription:
      'The State Admin Panel gives authorized administrators centralized oversight over pharmacy registration approvals, drug licence verification, user governance, batch recalls, central medicine catalog management, and statutory audit logs.',
    dashboardRoute: '/admin/dashboard',
    accentBg: 'bg-teal-50 border-teal-200 text-[#087F8C]',
    features: [
      {
        id: 'admin-dashboard',
        name: 'System Dashboard',
        icon: LayoutDashboard,
        iconBg: 'bg-teal-50 text-[#087F8C]',
        description:
          'Monitor platform-wide KPIs including registered customers, approved pharmacies, pending verifications, and active recalls.',
        howToUse: [
          'Open Dashboard from the Admin sidebar.',
          'Review summary cards and pending verification queues.',
          'Click quick-action links to inspect urgent items.',
        ],
        outcome:
          'Provides an executive overview of statewide pharmacy compliance and platform health.',
        route: '/admin/dashboard',
        ctaLabel: 'Go to System Dashboard',
      },
      {
        id: 'user-management',
        name: 'User Management',
        icon: Users,
        iconBg: 'bg-blue-50 text-blue-600',
        description:
          'View and manage registered customer and pharmacy owner accounts with role-based access controls.',
        howToUse: [
          'Navigate to User Management in the sidebar.',
          'Search or filter users by role or account status.',
          'Inspect user details or toggle account active status when required.',
        ],
        outcome:
          'Updates account access immediately and records all administrative changes in the audit trail.',
        route: '/admin/users',
        ctaLabel: 'Manage Users',
      },
      {
        id: 'pharmacy-requests',
        name: 'Pharmacy Registration Requests',
        icon: Clock,
        iconBg: 'bg-amber-50 text-amber-600',
        description:
          'Review new pharmacy store applications awaiting statutory verification before gaining dashboard access.',
        howToUse: [
          'Open Pharmacy Approvals from the sidebar.',
          'Filter by Pending Verification to inspect new submissions.',
          'Open an application to review owner, address, and licence details.',
        ],
        outcome:
          'Ensures only verified, licensed pharmacies can list stock and serve patients.',
        route: '/admin/verification',
        ctaLabel: 'Review Requests',
      },
      {
        id: 'licence-verification',
        name: 'Drug Licence Verification',
        icon: FileCheck,
        iconBg: 'bg-emerald-50 text-emerald-600',
        description:
          'Inspect uploaded government-issued drug licence documents (Form 20/21), DL numbers, and expiry dates.',
        howToUse: [
          'Select a pending pharmacy application in Pharmacy Approvals.',
          'Click View Document to inspect the uploaded licence PDF or image.',
          'Cross-check the DL number, issuing authority, and validity date.',
        ],
        outcome:
          'Verifies statutory compliance before authorizing pharmacy operations on PharmaPulse.',
        route: '/admin/licence-verification',
        ctaLabel: 'Verify Licences',
      },
      {
        id: 'approval-rejection',
        name: 'Pharmacy Approval & Rejection',
        icon: ShieldCheck,
        iconBg: 'bg-violet-50 text-violet-600',
        description:
          'Approve qualified pharmacy applications or reject invalid submissions with clear statutory remarks.',
        howToUse: [
          'Complete the licence inspection for a pending pharmacy.',
          'Click Approve Pharmacy to activate access, or Reject with a clear reason.',
          'Confirm the action in the prompt.',
        ],
        outcome:
          'Updates the pharmacy status in MongoDB, notifies the owner, and unlocks or blocks their portal.',
        route: '/admin/verification',
        ctaLabel: 'Open Approvals',
      },
      {
        id: 'registered-pharmacies',
        name: 'Registered Pharmacy Management',
        icon: Store,
        iconBg: 'bg-sky-50 text-sky-600',
        description:
          'Browse all approved pharmacies, inspect their operational status, and monitor their compliance history.',
        howToUse: [
          'Open Registered Pharmacies from the sidebar.',
          'Search by pharmacy name, city, or drug licence number.',
          'Open any pharmacy record to review verification history and inventory summary.',
        ],
        outcome:
          'Maintains an accurate statewide directory of verified partner pharmacies.',
        route: '/admin/pharmacies',
        ctaLabel: 'View Pharmacies',
      },
      {
        id: 'system-monitoring',
        name: 'System Monitoring',
        icon: Activity,
        iconBg: 'bg-rose-50 text-rose-600',
        description:
          'Monitor medicine batch recalls, regional shortage risks, and statutory audit logs across the network.',
        howToUse: [
          'Open Monitoring, Batch Recalls, or Audit Logs from the sidebar.',
          'Filter by date, severity, actor, or affected batch.',
          'Issue emergency batch recalls or inspect detailed activity records.',
        ],
        outcome:
          'Protects patient safety by halting recalled batches and preserving an append-only audit trail.',
        route: '/admin/audit-logs',
        ctaLabel: 'Open Monitoring',
      },
      {
        id: 'admin-reports',
        name: 'Reports',
        icon: BarChart3,
        iconBg: 'bg-indigo-50 text-indigo-600',
        description:
          'Generate and review platform analytics on shortages, expiry waste reduction, and pharmacy compliance.',
        howToUse: [
          'Open Reports & Analytics from the Admin sidebar.',
          'Select the reporting view or metric category.',
          'Review charts and summary tables for policy and supply decisions.',
        ],
        outcome:
          'Delivers clear statewide operational metrics for administrative oversight.',
        route: '/admin/reports',
        ctaLabel: 'Open Admin Reports',
      },
      {
        id: 'admin-settings',
        name: 'Administrative Settings',
        icon: Settings,
        iconBg: 'bg-slate-100 text-slate-700',
        description:
          'Configure admin profile, password security, system notification preferences, language, and date formats.',
        howToUse: [
          'Open Settings from the Admin sidebar.',
          'Select Profile, Security, Notifications, Preferences, or About PharmaPulse.',
          'Save your updates securely.',
        ],
        outcome:
          'Persists your administrative preferences across sessions.',
        route: '/admin/settings',
        ctaLabel: 'Open Admin Settings',
      },
    ],
  },
};

export const PanelGuide = () => {
  const { role } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const normalizedRole = useMemo(() => {
    if (role === 'customer') return 'customer';
    if (role === 'pharmacy_owner') return 'pharmacy_owner';
    if (['admin', 'state_admin', 'STATE_ADMIN'].includes(role)) return 'admin';
    return 'customer';
  }, [role]);

  const guide = PANEL_GUIDES[normalizedRole] || PANEL_GUIDES.customer;

  const filteredFeatures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return guide.features;
    return guide.features.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.howToUse.some((step) => step.toLowerCase().includes(q)) ||
        f.outcome.toLowerCase().includes(q)
    );
  }, [guide.features, searchQuery]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Top Header */}
      <div className="bg-white rounded-2xl border border-[#E5EAF0] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${guide.accentBg}`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              {guide.badge}
            </span>
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#172B4D] tracking-tight">
              {guide.title}
            </h1>
            <p className="text-sm text-[#697586] max-w-2xl">
              Step-by-step guide to every feature available in your authorized PharmaPulse workspace.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate(guide.dashboardRoute)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5EAF0] bg-[#F7F9FC] hover:bg-slate-100 text-sm font-semibold text-[#172B4D] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#087F8C]" />
            <span>Back to Dashboard</span>
          </button>
        </div>

        {/* About Panel Banner */}
        <div className="mt-5 p-4 rounded-xl bg-[#F7F9FC] border border-[#E5EAF0] flex items-start gap-3">
          <div className="p-2 rounded-lg bg-[#DDF5EE] text-[#087F8C] shrink-0 mt-0.5">
            <Info className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#172B4D]">{guide.aboutTitle}</h2>
            <p className="text-xs sm:text-sm text-[#697586] mt-0.5 leading-relaxed">
              {guide.aboutDescription}
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="mt-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search features, how-to steps, or actions..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#F7F9FC] border border-[#E5EAF0] rounded-xl text-sm text-[#202938] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#087F8C] focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Feature Cards Grid */}
      {filteredFeatures.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5EAF0] p-10 text-center">
          <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-[#172B4D]">No matching features found</p>
          <p className="text-xs text-[#697586] mt-1">
            Try searching with another keyword or clear the search box.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFeatures.map((feature) => {
            const IconComponent = feature.icon;
            const isExpanded = expandedId === feature.id;

            return (
              <div
                key={feature.id}
                className="bg-white rounded-2xl border border-[#E5EAF0] p-5 shadow-xs hover:border-[#087F8C]/40 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className={`p-2.5 rounded-xl shrink-0 ${feature.iconBg}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#172B4D]">{feature.name}</h3>
                        <p className="text-xs sm:text-sm text-[#697586] mt-1 leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* How to use */}
                  <div className="mt-4 pt-3.5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : feature.id)}
                      className="w-full flex items-center justify-between text-xs font-bold text-[#172B4D] uppercase tracking-wider mb-2 md:cursor-default"
                    >
                      <span>How to use it</span>
                      <span className="md:hidden text-[#087F8C]">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </span>
                    </button>
                    <ol
                      className={`space-y-1.5 text-xs text-[#202938] ${
                        isExpanded ? 'block' : 'hidden md:block'
                      }`}
                    >
                      {feature.howToUse.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="w-4 h-4 rounded-full bg-[#DDF5EE] text-[#087F8C] font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* What happens after clicking */}
                  <div
                    className={`mt-3 p-3 rounded-xl bg-[#F7F9FC] border border-[#E5EAF0] ${
                      isExpanded ? 'block' : 'hidden md:block'
                    }`}
                  >
                    <p className="text-[11px] font-bold text-[#087F8C] uppercase tracking-wider mb-0.5 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      What happens after clicking it
                    </p>
                    <p className="text-xs text-[#697586] leading-relaxed">{feature.outcome}</p>
                  </div>
                </div>

                {/* Action Link */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => navigate(feature.route)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#087F8C] hover:text-[#066B76] transition-colors"
                  >
                    <span>{feature.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
