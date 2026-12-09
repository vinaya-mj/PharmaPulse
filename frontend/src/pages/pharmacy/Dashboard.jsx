import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Package,
  TrendingUp,
  AlertTriangle,
  Clock,
  ArrowRightLeft,
  FileText,
  DollarSign,
  CheckCircle2,
  AlertOctagon,
  ShieldCheck,
  Building2,
  RefreshCw,
  Sparkles,
  ChevronRight,
  Film,
  ShoppingCart,
  Layers,
  Inbox,
  Truck,
  Archive,
  ClipboardList
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar
} from 'recharts';
import api from '../../api/client';
import { TutorialModal } from '../../components/TutorialModal';

export const PharmacyDashboard = () => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/analytics/pharmacy/dashboard');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load pharmacy dashboard:', err);
      setError(err.response?.data?.detail || 'Failed to connect to pharmacy database. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const { pharmacy, stats = {}, stock = {}, sales_trend = [], category_distribution = [], recent_activities = [] } = data || {};

  // Safe metric helper: returns '--' or null when in error state, instead of misleading zeros
  const isErr = Boolean(error);
  const totalMeds = isErr ? '—' : (stats.total_medicines ?? stock.ok_batches ?? 0);
  const activeUnits = isErr ? '—' : (stats.total_available_stock_units ?? stock.active_units ?? 0).toLocaleString();
  const lowStockCount = isErr ? '—' : (stats.low_stock_medicines ?? 0);
  const outOfStockCount = isErr ? '—' : (stats.out_of_stock_medicines ?? 0);
  const expiringSoonCount = isErr ? '—' : (stats.expiring_soon ?? stock.expiring_soon_batches ?? 0);
  const expiredQuarantined = isErr ? '—' : `${stats.expired_stock_quarantined ?? stock.expired_units ?? 0} units`;
  const expiredLossVal = isErr ? '—' : `₹${(stats.expired_loss_value ?? stock.expired_loss_value ?? 0).toLocaleString()}`;
  const todayRev = isErr ? '—' : `₹${(stats.today_sales_revenue ?? 0).toLocaleString()}`;
  const todayUnits = isErr ? '—' : `${stats.today_sales_units ?? 0} units dispensed today`;
  const monthlyRev = isErr ? '—' : `₹${(stats.monthly_sales_revenue ?? 0).toLocaleString()}`;
  const monthlyUnits = isErr ? '—' : `${(stats.monthly_sales_units ?? 0).toLocaleString()} units total`;
  const pendingReservations = isErr ? '—' : (stats.pending_customer_reservations ?? 0);
  const pendingPOs = isErr ? '—' : (stats.pending_purchase_orders ?? 0);
  const shortageMedicines = isErr ? '—' : (stats.high_risk_shortage_medicines ?? 0);
  const inventoryVal = isErr ? '—' : `₹${(stats.inventory_value ?? stock.inventory_valuation ?? 0).toLocaleString()}`;

  return (
    <div className="space-y-6">
      {/* Clean Healthcare Pharmacy Operations Header */}
      <div className="bg-white border border-[#E5EAF0] rounded-2xl p-6 sm:p-7 shadow-[0_1px_2px_rgba(23,43,77,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[#087F8C]">
              Licensed Pharmacy Operations Hub
            </span>
            {pharmacy?.status === 'verified' && (
              <span className="bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Verified CDSCO Store
              </span>
            )}
            {pharmacy?.status === 'approved' && (
              <span className="bg-[#DDF5EE] text-[#066671] border border-[#B5E8DD] text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Approved Chemist
              </span>
            )}
          </div>
          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[#172B4D] truncate">
            {pharmacy?.name || 'Pharmacy Dashboard'}
          </h1>
          <p className="text-[#697586] text-[14px] max-w-2xl leading-relaxed">
            Live overview of dispensary stock levels, sales velocity, customer holds, pending distributor shipments, and shortage risks.
          </p>
          <div className="flex items-center gap-3 text-[12px] text-[#697586] pt-0.5 flex-wrap">
            <span>DL No: <strong className="font-mono text-[#087F8C]">{pharmacy?.drug_license_no || pharmacy?.drug_licence_number || 'Form 20/21 Verified'}</strong></span>
            <span>•</span>
            <span>Location: <strong className="text-[#202938]">{pharmacy?.city || 'Bengaluru'}</strong></span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            className="px-3.5 h-10 bg-[#F7F9FC] hover:bg-[#EDF9F8] text-[#172B4D] border border-[#E5EAF0] text-[13px] font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
            title="Watch Pharmacy Video Tutorial"
          >
            <Film className="w-4 h-4 text-[#087F8C]" />
            <span>Watch Tutorial</span>
          </button>
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="px-3.5 h-10 bg-white hover:bg-[#F7F9FC] text-[#202938] border border-[#E5EAF0] rounded-lg transition-colors flex items-center gap-1.5 text-[13px] font-semibold cursor-pointer"
            title="Refresh Live Database Stats"
          >
            <RefreshCw className={`w-4 h-4 text-[#697586] ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <Link
            to="/pharmacy/add-medicine"
            className="px-4 h-10 bg-[#087F8C] hover:bg-[#066671] text-white text-[13px] font-semibold rounded-lg transition-colors shadow-xs flex items-center gap-2"
          >
            <Package className="w-4 h-4" />
            <span>Add Medicine</span>
          </Link>
        </div>
      </div>

      {/* Clear Database Connection Error Banner */}
      {error && (
        <div className="p-4 sm:p-5 bg-rose-50 border border-rose-200 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-900 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
            </div>
            <div>
              <p className="font-extrabold text-rose-950 text-sm">Database Connection Unavailable</p>
              <p className="text-rose-700 text-xs mt-0.5">{error}</p>
              <p className="text-[11px] text-rose-600 mt-1">
                Notice: Metrics are shown as unavailable (—) rather than misleading zeros to reflect live database status.
              </p>
            </div>
          </div>
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="px-4 py-2 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 transition-colors shadow-xs shrink-0 flex items-center justify-center gap-1.5 self-start sm:self-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Retrying...' : 'Retry Connection'}</span>
          </button>
        </div>
      )}

      {/* 12 Live Summary KPI Cards (Consistent height, padding, icons, typography) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-navy-950 uppercase tracking-wider flex items-center gap-2">
            <span>Operational Summary Metrics</span>
            <span className="text-[10px] font-semibold text-slate-400 normal-case">(Click any metric to manage)</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* 1. Total Medicines */}
          <Link
            to="/pharmacy/inventory"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Medicines</span>
              <div className="w-8 h-8 flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-navy-900">{totalMeds}</p>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-emerald-700 font-semibold truncate">
                <span>View full catalogue</span>
                <ChevronRight className="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </p>
            </div>
          </Link>

          {/* 2. Total Available Stock Units */}
          <Link
            to="/pharmacy/inventory"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Available Stock Units</span>
              <div className="w-8 h-8 flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-emerald-700">{activeUnits}</p>
              <p className="text-xs text-slate-500 mt-0.5 font-semibold group-hover:text-emerald-700 truncate">
                Non-expired shelf inventory
              </p>
            </div>
          </Link>

          {/* 3. Low-Stock Medicines */}
          <Link
            to="/pharmacy/inventory?filter=low"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-amber-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Low-Stock Medicines</span>
              <div className="w-8 h-8 flex items-center justify-center bg-amber-50 text-amber-600 rounded-xl group-hover:bg-amber-600 group-hover:text-white transition-colors shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-amber-600">{lowStockCount}</p>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-amber-700 font-semibold truncate">
                <span>&le; 10 units buffer</span>
                <ChevronRight className="w-3 h-3 shrink-0" />
              </p>
            </div>
          </Link>

          {/* 4. Out-of-Stock Medicines */}
          <Link
            to="/pharmacy/inventory?filter=out"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-rose-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Out-of-Stock</span>
              <div className="w-8 h-8 flex items-center justify-center bg-rose-50 text-rose-600 rounded-xl group-hover:bg-rose-600 group-hover:text-white transition-colors shrink-0">
                <AlertOctagon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-rose-600">{outOfStockCount}</p>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-rose-700 font-semibold truncate">
                <span>0 units on shelf</span>
                <ChevronRight className="w-3 h-3 shrink-0" />
              </p>
            </div>
          </Link>

          {/* 5. Expiring Soon (30 Days) */}
          <Link
            to="/pharmacy/expiry-risk"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-amber-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Expiring Soon (30D)</span>
              <div className="w-8 h-8 flex items-center justify-center bg-amber-50 text-amber-600 rounded-xl group-hover:bg-amber-600 group-hover:text-white transition-colors shrink-0">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-amber-600">{expiringSoonCount}</p>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-amber-700 font-semibold truncate">
                <span>FEFO waste reduction</span>
                <ChevronRight className="w-3 h-3 shrink-0" />
              </p>
            </div>
          </Link>

          {/* 6. Expired Stock Quarantined */}
          <Link
            to="/pharmacy/expiry-report"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-rose-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Expired Stock Quarantined</span>
              <div className="w-8 h-8 flex items-center justify-center bg-rose-50 text-rose-600 rounded-xl group-hover:bg-rose-600 group-hover:text-white transition-colors shrink-0">
                <Archive className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-rose-700">{expiredQuarantined}</p>
              <p className="text-xs text-slate-500 mt-0.5 font-semibold truncate">
                Loss: <strong className="text-rose-700">{expiredLossVal}</strong>
              </p>
            </div>
          </Link>

          {/* 7. Today's Sales */}
          <Link
            to="/pharmacy/sales"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Today's Sales</span>
              <div className="w-8 h-8 flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-navy-900 font-mono">{todayRev}</p>
              <p className="text-xs text-slate-500 mt-0.5 font-semibold truncate">
                {todayUnits}
              </p>
            </div>
          </Link>

          {/* 8. Monthly Sales (Past 30 Days) */}
          <Link
            to="/pharmacy/sales"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Monthly Sales (30D)</span>
              <div className="w-8 h-8 flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-emerald-700 font-mono">{monthlyRev}</p>
              <p className="text-xs text-slate-500 mt-0.5 font-semibold truncate">
                {monthlyUnits}
              </p>
            </div>
          </Link>

          {/* 9. Pending Customer Reservations */}
          <Link
            to="/pharmacy/requests"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending QR Holds</span>
              <div className="w-8 h-8 flex items-center justify-center bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
                <ClipboardList className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-navy-900">{pendingReservations}</p>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-blue-700 font-semibold truncate">
                <span>Scan / Dispense at counter</span>
                <ChevronRight className="w-3 h-3 shrink-0" />
              </p>
            </div>
          </Link>

          {/* 10. Pending Purchase Orders */}
          <Link
            to="/pharmacy/purchase-orders"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending Purchase Orders</span>
              <div className="w-8 h-8 flex items-center justify-center bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors shrink-0">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-navy-900">{pendingPOs}</p>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-indigo-700 font-semibold truncate">
                <span>Inbound distributor orders</span>
                <ChevronRight className="w-3 h-3 shrink-0" />
              </p>
            </div>
          </Link>

          {/* 11. High-Risk Shortage Medicines */}
          <Link
            to="/pharmacy/predictions"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-rose-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">High Shortage Risk</span>
              <div className="w-8 h-8 flex items-center justify-center bg-rose-50 text-rose-600 rounded-xl group-hover:bg-rose-600 group-hover:text-white transition-colors shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-rose-600">{shortageMedicines}</p>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-rose-700 font-semibold truncate">
                <span>AI demand forecast alert</span>
                <ChevronRight className="w-3 h-3 shrink-0" />
              </p>
            </div>
          </Link>

          {/* 12. Inventory Valuation */}
          <Link
            to="/pharmacy/batches"
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between min-h-[148px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Inventory Value</span>
              <div className="w-8 h-8 flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-emerald-700 font-mono">{inventoryVal}</p>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 group-hover:text-emerald-700 font-semibold truncate">
                <span>View batch financial details</span>
                <ChevronRight className="w-3 h-3 shrink-0" />
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* Analytics Charts & Recent Operational Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Charts (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Sales & Consumption Trend Area Chart */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-navy-900 text-sm">30-Day Dispensation & Sales Trend</h3>
                <p className="text-xs text-slate-500">Live units sold recorded in database</p>
              </div>
              <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <TrendingUp className="w-4 h-4" />
              </span>
            </div>

            <div className="h-64 w-full">
              {sales_trend && sales_trend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sales_trend}>
                    <defs>
                      <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f2744', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                    />
                    <Area type="monotone" dataKey="quantity" name="Units Sold" stroke="#10b981" strokeWidth={2.5} fill="url(#salesGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400 space-y-2">
                  <Inbox className="w-8 h-8 opacity-40" />
                  <span>No recent sales transactions recorded.</span>
                </div>
              )}
            </div>
          </div>

          {/* Category Stock Distribution Bar Chart */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-navy-900 text-sm">Therapeutic Category Inventory Distribution</h3>
                <p className="text-xs text-slate-500">Stocked units across drug categories</p>
              </div>
              <span className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Package className="w-4 h-4" />
              </span>
            </div>

            <div className="h-60 w-full">
              {category_distribution && category_distribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={category_distribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="category" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f2744', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                    />
                    <Bar dataKey="units" name="Stock Units" fill="#0f2744" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-xs text-slate-400 space-y-2">
                  <Inbox className="w-8 h-8 opacity-40" />
                  <span>No inventory categorization available.</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Recent Activities Feed (4 cols) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-navy-900 text-sm">Recent Operational Activities</h3>
              <p className="text-xs text-slate-400">Live dispensary event stream</p>
            </div>
            <span className="p-2 bg-slate-100 text-slate-600 rounded-xl">
              <Clock className="w-4 h-4" />
            </span>
          </div>

          {recent_activities.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 space-y-2">
              <Inbox className="w-8 h-8 opacity-40 mx-auto" />
              <p>No recent operational events logged yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recent_activities.map((act, idx) => (
                <Link
                  key={idx}
                  to={act.link || '/pharmacy/dashboard'}
                  className="p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/50 border border-slate-100 hover:border-emerald-200 transition-all block group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-navy-950 text-xs group-hover:text-emerald-800 transition-colors">
                      {act.title}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {String(act.timestamp).slice(0, 10)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {act.description}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        initialTab="pharmacy"
      />
    </div>
  );
};
