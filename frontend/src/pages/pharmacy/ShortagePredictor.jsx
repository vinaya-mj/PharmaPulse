import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Truck,
  RefreshCw,
  Info,
  ShoppingCart,
  ArrowRight,
  Sparkles,
  PackageCheck,
  Film
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { TutorialModal } from '../../components/TutorialModal';

export const ShortagePredictor = () => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [filterRisk, setFilterRisk] = useState('');
  const [loading, setLoading] = useState(true);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const fetchShortages = async () => {
    setLoading(true);
    try {
      const res = await api.get('/ml/shortages');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load shortages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShortages();
  }, []);

  const { summary = {}, supplier_lead_time_days = 3, items = [] } = data || {};

  const filteredItems = filterRisk
    ? items.filter((i) => i.risk_level?.toLowerCase() === filterRisk.toLowerCase())
    : items;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#E5EAF0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,43,77,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] rounded-full text-[12px] font-semibold mb-2.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span>AI Shortage Early Warning Matrix</span>
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[#172B4D]">
            Medicine Stockout &amp; Shortage Predictor
          </h1>
          <p className="text-[#697586] text-[13px] sm:text-[14px] mt-1 max-w-xl leading-relaxed">
            Proactive lead-time safety stock modeling. Detect impending stockouts before supplies deplete, ensuring uninterrupted patient access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            className="px-3.5 h-10 bg-[#F7F9FC] hover:bg-[#EDF9F8] text-[#172B4D] border border-[#E5EAF0] rounded-lg text-[13px] font-semibold transition-colors flex items-center gap-2 cursor-pointer"
            title="Watch AI Prediction Tutorial"
          >
            <Film className="w-4 h-4 text-[#087F8C]" />
            <span>Watch AI Tutorial</span>
          </button>
          <button
            onClick={fetchShortages}
            disabled={loading}
            className="px-4 h-10 bg-[#087F8C] hover:bg-[#066671] text-white rounded-lg text-[13px] font-semibold transition-colors flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Risk Scan</span>
          </button>
        </div>
      </div>

      {/* KPI Cards & Filter Pills */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          onClick={() => setFilterRisk('')}
          className={`p-5 rounded-3xl border text-left transition-all ${
            filterRisk === ''
              ? 'bg-navy-900 text-white border-navy-900 shadow-md'
              : 'bg-white text-navy-900 border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">All Monitored SKUs</span>
          <p className="text-2xl font-black mt-1">{items.length}</p>
          <span className="text-xs font-semibold opacity-80 mt-1 block">Full Catalog Scan</span>
        </button>

        <button
          onClick={() => setFilterRisk('High')}
          className={`p-5 rounded-3xl border text-left transition-all ${
            filterRisk === 'High'
              ? 'bg-rose-600 text-white border-rose-600 shadow-md'
              : 'bg-white text-rose-600 border-slate-200 hover:border-rose-300'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Critical / High Risk</span>
          <p className="text-2xl font-black mt-1">{summary.High || 0}</p>
          <span className="text-xs font-semibold opacity-80 mt-1 block">&lt; Lead Time Days</span>
        </button>

        <button
          onClick={() => setFilterRisk('Medium')}
          className={`p-5 rounded-3xl border text-left transition-all ${
            filterRisk === 'Medium'
              ? 'bg-amber-600 text-white border-amber-600 shadow-md'
              : 'bg-white text-amber-700 border-slate-200 hover:border-amber-300'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Moderate Watch</span>
          <p className="text-2xl font-black mt-1">{summary.Medium || 0}</p>
          <span className="text-xs font-semibold opacity-80 mt-1 block">Buffer Depleting</span>
        </button>

        <button
          onClick={() => setFilterRisk('Low')}
          className={`p-5 rounded-3xl border text-left transition-all ${
            filterRisk === 'Low'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
              : 'bg-white text-emerald-700 border-slate-200 hover:border-emerald-300'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Adequate Stock</span>
          <p className="text-2xl font-black mt-1">{summary.Low || 0}</p>
          <span className="text-xs font-semibold opacity-80 mt-1 block">Safe Inventory Level</span>
        </button>
      </div>

      {/* Supplier Lead Time Notice */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between text-xs text-blue-900">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-blue-600 flex-shrink-0" />
          <span>Configured Supplier Replenishment Lead Time: <strong>{supplier_lead_time_days} Days</strong></span>
        </div>
        <span className="font-semibold text-blue-700">Safety Buffer: 20% Dynamic</span>
      </div>

      {/* List of Shortage Predictions */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Evaluating stockout probabilities...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
          <PackageCheck className="w-12 h-12 text-emerald-500 mx-auto" />
          <p className="text-base font-bold text-navy-900">No medicines in selected risk bracket</p>
          <p className="text-xs text-slate-500">Your inventory is well-balanced for current daily demand rates.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item, idx) => {
            const med = item.medicine;
            const isHigh = item.risk_level === 'High' || item.risk_level === 'Critical';
            return (
              <div
                key={idx}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs card-hover flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-black text-navy-900 text-base">
                      {med.name} {med.strength}
                    </h3>
                    <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-lg font-bold">
                      {med.category}
                    </span>
                    <StatusBadge status={item.risk_level} />
                  </div>

                  {/* Metrics Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Usable Stock</span>
                      <span className="font-extrabold text-navy-900 text-sm">{item.current_stock} Units</span>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Daily Consumption</span>
                      <span className="font-extrabold text-navy-900 text-sm">~{item.daily_demand?.toFixed(1)} u/day</span>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Days of Cover</span>
                      <span className={`font-extrabold text-sm ${isHigh ? 'text-rose-600' : 'text-slate-800'}`}>
                        {item.days_of_cover != null ? `${item.days_of_cover.toFixed(1)} Days` : 'N/A'}
                      </span>
                    </div>
                    <div className="p-2.5 bg-slate-50 rounded-xl">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Safety Buffer</span>
                      <span className="font-extrabold text-navy-900 text-sm">{item.safety_stock} Units</span>
                    </div>
                  </div>

                  {/* AI Rationale Reasons */}
                  {item.reasons && item.reasons.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {item.reasons.map((r, rIdx) => (
                        <p key={rIdx} className="text-xs text-slate-500 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 flex-shrink-0" />
                          <span>{r}</span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Reorder Recommendation Box */}
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 md:w-64 flex-shrink-0 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                      AI Suggested Action
                    </span>
                    <p className="text-xl font-black text-navy-900 mt-1">
                      {item.recommended_reorder_qty > 0 ? (
                        <>Reorder <span className="text-emerald-700">{item.recommended_reorder_qty}</span> u</>
                      ) : (
                        <span className="text-emerald-700">Optimal Stock</span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Restores 15-day buffer beyond supplier lead window.
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        initialTab="ai"
      />
    </div>
  );
};
