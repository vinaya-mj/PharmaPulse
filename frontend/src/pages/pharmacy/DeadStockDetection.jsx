import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Archive,
  TrendingDown,
  Clock,
  DollarSign,
  ArrowRightLeft,
  Percent,
  RefreshCw,
  CheckCircle,
  HelpCircle,
  Package,
  Calendar
} from 'lucide-react';
import api from '../../api/client';

export const DeadStockDetection = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [thresholdDays, setThresholdDays] = useState(60);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'non_moving', 'slow_moving'
  const [actionFeedback, setActionFeedback] = useState(null);

  const fetchDeadStock = async (days = thresholdDays) => {
    setLoading(true);
    try {
      const res = await api.get(`/pharmacy/dead-stock?stagnant_days_threshold=${days}`);
      setData(res.data);
    } catch (err) {
      console.error('Failed to load dead stock:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeadStock();
  }, [thresholdDays]);

  const items = data?.items || [];
  const filteredItems = items.filter((item) => {
    if (activeTab === 'non_moving') return item.classification === 'non_moving';
    if (activeTab === 'slow_moving') return item.classification === 'slow_moving';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Page Header Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-navy-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full text-xs font-bold mb-3">
            <Archive className="w-3.5 h-3.5 text-amber-400" />
            Capital Recovery & Waste Prevention
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Dead Stock Detection
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed">
            Identifies non-moving stock with no recent dispensing history. Highlights capital tied up in slow velocity batches and suggests proactive FEFO liquidation discounts.
          </p>
          <p className="text-xs text-amber-300 font-semibold mt-1">
            💡 <strong>How to use:</strong> Filter non-moving batches (&gt;60 days unsold), apply clearance discount markdown percentages, or initiate stock transfers to peer dispensaries.
          </p>
        </div>

        {/* Locked Capital KPI */}
        <div className="relative z-10 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center gap-4 flex-shrink-0">
          <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-slate-300 text-[10px] uppercase font-bold">Total Tied-Up Capital</p>
            <p className="font-black text-amber-400 text-xl">
              ₹{Number(data?.total_locked_capital || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-slate-300 text-[11px] font-semibold">{data?.total_dead_stock_units || 0} Stagnant Units</p>
          </div>
        </div>

        <div className="absolute right-0 top-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Control Filters & Threshold */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Classification Tabs */}
        <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white text-navy-950 shadow-xs'
                : 'text-slate-600 hover:text-navy-950'
            }`}
          >
            All Stagnant ({items.length})
          </button>
          <button
            onClick={() => setActiveTab('non_moving')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'non_moving'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-rose-700'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Non-Moving &gt;{thresholdDays}d ({data?.non_moving_count || 0})</span>
          </button>
          <button
            onClick={() => setActiveTab('slow_moving')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'slow_moving'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-amber-700'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Slow-Moving ({data?.slow_moving_count || 0})</span>
          </button>
        </div>

        {/* Days Stagnant Selector & Refresh */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <span>Threshold:</span>
            <select
              value={thresholdDays}
              onChange={(e) => setThresholdDays(Number(e.target.value))}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-navy-950 focus:outline-hidden"
            >
              <option value="30">30 Days</option>
              <option value="60">60 Days (Default)</option>
              <option value="90">90 Days</option>
              <option value="120">120 Days</option>
            </select>
          </label>

          <button
            onClick={() => fetchDeadStock()}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
            title="Refresh dead stock detection"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Table / Cards */}
      {loading ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <span className="w-8 h-8 border-3 border-amber-600 border-t-transparent rounded-full animate-spin inline-block" />
          <p className="text-xs font-bold text-slate-600">
            Scanning medicine batch sales velocities and shelf dwell times...
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="text-base font-bold text-navy-950">Excellent Inventory Velocity!</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No medicine batches in your inventory exceed the {thresholdDays}-day stagnation threshold. All medicines have recent sales or active movement.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-extrabold text-[10px]">
                  <th className="py-3.5 px-5">Medicine & Batch</th>
                  <th className="py-3.5 px-4">Classification</th>
                  <th className="py-3.5 px-4 text-center">Stagnant Days</th>
                  <th className="py-3.5 px-4 text-right">In Stock</th>
                  <th className="py-3.5 px-4 text-right">Tied-Up Capital</th>
                  <th className="py-3.5 px-4">Expiry Date</th>
                  <th className="py-3.5 px-5">AI Recommendation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const isNonMoving = item.classification === 'non_moving';
                  return (
                    <tr key={item.batch_id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-black text-navy-950 text-sm">{item.medicine_name}</div>
                        <div className="text-slate-500 text-[11px]">
                          Batch: <strong className="font-mono text-navy-900">{item.batch_number}</strong> • {item.strength || item.category}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        {isNonMoving ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-extrabold uppercase">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            Non-Moving
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[10px] font-extrabold uppercase">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Slow-Moving
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-center">
                        <span className="font-black text-navy-950 text-sm">{item.days_stagnant}</span>
                        <span className="text-[10px] text-slate-400 block">days idle</span>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <span className="font-black text-navy-950 text-sm">{item.quantity}</span>
                        <span className="text-[10px] text-slate-400 block">units</span>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <span className="font-black text-amber-700 text-sm">
                          ₹{Number(item.locked_capital).toFixed(2)}
                        </span>
                        <span className="text-[10px] text-slate-400 block">@ ₹{item.purchase_price} cost</span>
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-bold text-navy-950">{item.expiry_date}</div>
                        <div className="text-[10px] text-slate-400">{item.days_until_expiry} days remaining</div>
                      </td>

                      <td className="py-4 px-5">
                        <div className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl space-y-1">
                          <p className="font-extrabold text-amber-900 text-[11px]">
                            {item.recommendation}
                          </p>
                          <div className="flex items-center gap-2 pt-1">
                            <span className="text-[10px] font-semibold text-amber-700">
                              Suggested Action: Apply {item.suggested_discount_percent}% FEFO Clearance Discount
                            </span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
