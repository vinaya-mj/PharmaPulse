import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Clock,
  AlertTriangle,
  ArrowRightLeft,
  ShieldAlert,
  CheckCircle2,
  DollarSign,
  ArrowRight,
  RefreshCw,
  AlertOctagon,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const ExpiryReduction = () => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [filterRisk, setFilterRisk] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchExpiryRisks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/ml/expiry-risks');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load expiry risks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpiryRisks();
  }, []);

  const { summary = {}, estimated_value_at_risk = 0, items = [] } = data || {};

  const filteredItems = filterRisk
    ? items.filter((i) => i.risk_level?.toLowerCase() === filterRisk.toLowerCase())
    : items;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full text-xs font-bold mb-3">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            FEFO Shelf-Life Dynamic Protection
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Expiry Waste Reduction
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 max-w-xl">
            First-Expired-First-Out dynamic consumption matching calculates projected unsold units before expiration, alerting you in time to coordinate inter-pharmacy transfers.
          </p>
          <p className="text-xs text-amber-300 font-semibold mt-1">
            💡 <strong>How to use:</strong> Identify batches with high waste risk (&gt;50% projected unsold). Coordinate inter-pharmacy transfers or apply markdowns before expiration.
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center gap-4">
          <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-slate-300 text-[10px] uppercase font-bold">Total Capital at Risk</p>
            <p className="text-2xl font-black text-white">
              ₹{estimated_value_at_risk?.toLocaleString() || 0}
            </p>
          </div>
        </div>
      </div>

      {/* KPI Filter Pills */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          onClick={() => setFilterRisk('')}
          className={`p-5 rounded-3xl border text-left transition-all ${
            filterRisk === ''
              ? 'bg-navy-900 text-white border-navy-900 shadow-md'
              : 'bg-white text-navy-900 border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">All Batches</span>
          <p className="text-2xl font-black mt-1">{items.length}</p>
          <span className="text-xs font-semibold opacity-80 mt-1 block">Active Tracking</span>
        </button>

        <button
          onClick={() => setFilterRisk('High')}
          className={`p-5 rounded-3xl border text-left transition-all ${
            filterRisk === 'High'
              ? 'bg-rose-600 text-white border-rose-600 shadow-md'
              : 'bg-white text-rose-600 border-slate-200 hover:border-rose-300'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">High Waste Risk</span>
          <p className="text-2xl font-black mt-1">{summary.High || 0}</p>
          <span className="text-xs font-semibold opacity-80 mt-1 block">&gt;50% Unsold Projected</span>
        </button>

        <button
          onClick={() => setFilterRisk('Medium')}
          className={`p-5 rounded-3xl border text-left transition-all ${
            filterRisk === 'Medium'
              ? 'bg-amber-600 text-white border-amber-600 shadow-md'
              : 'bg-white text-amber-700 border-slate-200 hover:border-amber-300'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Medium Watch</span>
          <p className="text-2xl font-black mt-1">{summary.Medium || 0}</p>
          <span className="text-xs font-semibold opacity-80 mt-1 block">20% - 50% Unsold</span>
        </button>

        <button
          onClick={() => setFilterRisk('Expired')}
          className={`p-5 rounded-3xl border text-left transition-all ${
            filterRisk === 'Expired'
              ? 'bg-slate-800 text-white border-slate-800 shadow-md'
              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Already Expired</span>
          <p className="text-2xl font-black mt-1">{summary.Expired || 0}</p>
          <span className="text-xs font-semibold opacity-80 mt-1 block">Quarantine Required</span>
        </button>
      </div>

      {/* List of Batch Expiry Items */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Calculating FEFO sales velocities...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <p className="text-base font-bold text-navy-900">No batches match this filter</p>
          <p className="text-xs text-slate-500">Your batches have healthy shelf-life margins against expected demand.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => (
            <div
              key={item.batch_id}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs card-hover flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-black text-navy-900 text-base">{item.medicine?.name}</h3>
                  <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-lg font-bold">
                    Batch: {item.batch_number}
                  </span>
                  <StatusBadge status={item.risk_level} />
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Expiry Date</span>
                    <span className="font-extrabold text-navy-900 text-sm">
                      {new Date(item.expiry_date).toLocaleDateString()} ({item.days_to_expiry}d left)
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Current Qty</span>
                    <span className="font-extrabold text-navy-900 text-sm">{item.quantity} Units</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Projected Unsold</span>
                    <span className="font-extrabold text-rose-600 text-sm">{item.expected_unsold_qty} Units</span>
                  </div>
                  <div className="p-2.5 bg-slate-50 rounded-xl">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Loss Value at Risk</span>
                    <span className="font-extrabold text-amber-700 text-sm">
                      ₹{(item.expected_unsold_qty * (item.purchase_price || 0)).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Rationale Reasons */}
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

              {/* Action Recommendation */}
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 md:w-64 flex-shrink-0 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                    Recommended Action
                  </span>
                  <p className="text-sm font-bold text-navy-900 mt-1">
                    {item.recommended_action}
                  </p>
                </div>

                {item.risk_level === 'High' && item.medicine?.transferable && (
                  <Link
                    to="/pharmacy/coordination"
                    className="mt-4 w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5"
                  >
                    <span>Coordinate Transfer</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
