import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Package,
  TrendingDown,
  RefreshCw,
  PlusCircle,
  ArrowRightLeft,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const LowStockAlerts = () => {
  const { t } = useTranslation();
  const [alertsData, setAlertsData] = useState({ low_stock: [], critical: [] });
  const [threshold, setThreshold] = useState(25);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/inventory/alerts?low_stock_threshold=${threshold}`);
      setAlertsData({
        low_stock: res.data.low_stock || [],
        critical: res.data.critical || [],
      });
    } catch (err) {
      console.error('Failed to load low stock alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [threshold]);

  const items = alertsData.low_stock;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
              Inventory Depletion Guard
            </span>
            <span className="text-xs text-slate-400 font-medium">Reorder Advisory</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            {t('menu.lowStockAlerts', 'Low Stock & Depletion Alerts')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Real-time monitoring of SKU inventory levels falling below safety buffers. Prevent stockouts with early supplier procurement or network transfer requests.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 text-xs">
            <span className="text-slate-500 font-bold text-[11px]">Threshold:</span>
            <select
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="bg-white border border-slate-200 rounded-lg px-2 py-1 font-bold text-navy-900 text-xs"
            >
              <option value={10}>&lt; 10 units</option>
              <option value={25}>&lt; 25 units</option>
              <option value={50}>&lt; 50 units</option>
            </select>
          </div>
          <button
            onClick={fetchAlerts}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Auditing inventory thresholds...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <p className="text-base font-bold text-navy-900">All medicines comfortably above safety stock</p>
          <p className="text-xs text-slate-500">No SKUs currently below the {threshold}-unit threshold.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-3xl p-6 border border-amber-200/80 shadow-xs card-hover flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="truncate">
                    <h3 className="font-black text-navy-900 text-base truncate">
                      {item.medicine_name || item.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Brand: {item.brand || 'Generic'} ({item.strength || 'Std'})
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200 flex-shrink-0">
                    Low Stock
                  </span>
                </div>

                <div className="p-3.5 bg-amber-50/70 rounded-2xl border border-amber-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-amber-800 uppercase block">Current Stock</span>
                    <strong className="text-lg font-black text-navy-900">{item.current_quantity || item.quantity}</strong>
                    <span className="text-slate-500 text-[11px] ml-1">units remaining</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Safety Buffer</span>
                    <strong className="text-xs font-bold text-slate-600">{threshold} units</strong>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span>Suggested Reorder:</span>
                    <strong className="text-emerald-700 font-bold">
                      +{Math.max(50, threshold * 2 - (item.current_quantity || item.quantity))} units
                    </strong>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                <Link
                  to="/pharmacy/coordination"
                  className="flex-1 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 border border-blue-200"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Request Transfer</span>
                </Link>
                <Link
                  to="/pharmacy/add-medicine"
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Receive Batch</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
