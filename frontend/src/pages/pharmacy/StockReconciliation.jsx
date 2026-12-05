import React, { useState, useEffect } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  Package,
  Layers,
  RefreshCw,
  Search,
  Filter,
  DollarSign
} from 'lucide-react';
import api from '../../api/client';

export const StockReconciliation = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({});
  const [reasons, setReasons] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [report, setReport] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await api.get('/pharmacy/stock-reconciliation/items');
      const list = res.data?.items || [];
      setItems(list);

      // Initialize counts with system quantities as baseline
      const initialCounts = {};
      const initialReasons = {};
      list.forEach((item) => {
        initialCounts[item.batch_id] = item.system_quantity;
        initialReasons[item.batch_id] = '';
      });
      setCounts(initialCounts);
      setReasons(initialReasons);
      setReport(null);
    } catch (err) {
      console.error('Failed to load reconciliation items:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleCountChange = (batchId, val) => {
    const num = val === '' ? '' : Math.max(0, parseInt(val, 10) || 0);
    setCounts((prev) => ({ ...prev, [batchId]: num }));
  };

  const handleReasonChange = (batchId, val) => {
    setReasons((prev) => ({ ...prev, [batchId]: val }));
  };

  // Submit counts for variance generation
  const handleSubmitReconciliation = async () => {
    const payloadItems = items.map((item) => {
      const phys = counts[item.batch_id] === '' ? item.system_quantity : counts[item.batch_id];
      return {
        batch_id: item.batch_id,
        physical_quantity: phys,
        reason: reasons[item.batch_id] || (phys !== item.system_quantity ? 'Physical audit variance' : 'Count verified'),
      };
    });

    setSubmitting(true);
    try {
      const res = await api.post('/pharmacy/stock-reconciliation/submit', {
        items: payloadItems,
      });
      setReport(res.data);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to submit reconciliation report');
    } finally {
      setSubmitting(false);
    }
  };

  // Confirm adjustment and commit to active inventory batches
  const handleConfirmAudit = async () => {
    if (!report?.reconciliation_id) return;
    const confirm = window.confirm(
      'Are you sure you want to apply these physical inventory corrections? All batch quantities will be updated to match physical counts and adjustment audit logs will be permanently recorded.'
    );
    if (!confirm) return;

    setConfirming(true);
    try {
      const res = await api.post(
        `/pharmacy/stock-reconciliation/${report.reconciliation_id}/confirm`
      );
      alert(res.data?.message || 'Inventory successfully reconciled and updated!');
      await fetchItems();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to confirm reconciliation adjustments');
    } finally {
      setConfirming(false);
    }
  };

  const filteredItems = items.filter(
    (i) =>
      i.medicine_name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      i.batch_number.toLowerCase().includes(searchFilter.toLowerCase())
  );

  // Live client-side statistics
  const totalSystemUnits = items.reduce((acc, i) => acc + i.system_quantity, 0);
  const totalPhysicalUnits = items.reduce((acc, i) => {
    const val = counts[i.batch_id];
    return acc + (val === '' ? i.system_quantity : Number(val) || 0);
  }, 0);
  const netVariance = totalPhysicalUnits - totalSystemUnits;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-navy-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full text-xs font-bold mb-3">
            <ClipboardCheck className="w-3.5 h-3.5 text-blue-400" />
            Physical Stock Audit & Shrinkage Control
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Stock Reconciliation
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed">
            Record physical shelf counts, identify missing or unrecorded batches, and apply audited corrections directly to your inventory database.
          </p>
          <p className="text-xs text-blue-300 font-semibold mt-1">
            💡 <strong>How to use:</strong> Enter actual physical pack counts for each batch, enter the discrepancy reason if variance exists, then click <em>'Submit Reconciliation Count'</em>.
          </p>
        </div>

        {/* Live Variance KPI */}
        <div className="relative z-10 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center gap-4 flex-shrink-0">
          <div className="p-3 bg-blue-500/20 text-blue-400 rounded-xl">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-slate-300 text-[10px] uppercase font-bold">Physical Audit Net Variance</p>
            <p
              className={`font-black text-xl ${
                netVariance === 0
                  ? 'text-emerald-400'
                  : netVariance > 0
                  ? 'text-blue-400'
                  : 'text-rose-400'
              }`}
            >
              {netVariance > 0 ? `+${netVariance}` : netVariance} Units
            </p>
            <p className="text-slate-300 text-[11px] font-semibold">{items.length} Tracked Batches</p>
          </div>
        </div>

        <div className="absolute right-0 top-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Variance Report Notification / Confirmation Banner */}
      {report && (
        <div className="p-6 bg-white rounded-3xl border-2 border-emerald-500 shadow-lg space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-black text-navy-950 text-base">
                  Reconciliation Audit #{report.reconciliation_id} Prepared
                </h3>
                <p className="text-xs text-slate-500">
                  {report.summary.matched} Matched • {report.summary.missing} Missing •{' '}
                  {report.summary.excess} Excess
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReport(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
              >
                Modify Counts
              </button>
              <button
                type="button"
                onClick={handleConfirmAudit}
                disabled={confirming}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{confirming ? 'Applying adjustments...' : 'Confirm & Apply Adjustments'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Controls & Search */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search batches by medicine name or batch code..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-navy-950 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchItems}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
            title="Reload items"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>

          <button
            onClick={handleSubmitReconciliation}
            disabled={submitting || items.length === 0}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>{submitting ? 'Generating Report...' : 'Generate Reconciliation Report'}</span>
          </button>
        </div>
      </div>

      {/* Main Reconciliation Table */}
      {loading ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <span className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin inline-block" />
          <p className="text-xs font-bold text-slate-600">Loading active inventory batches for physical audit...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <Package className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-navy-950">No batches found</h3>
          <p className="text-xs text-slate-500">
            No medicine inventory batches are currently registered to your pharmacy.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-extrabold text-[10px]">
                  <th className="py-3.5 px-5">Medicine & Formula</th>
                  <th className="py-3.5 px-4">Batch Number</th>
                  <th className="py-3.5 px-4 text-center">Expiry</th>
                  <th className="py-3.5 px-4 text-center">System Qty</th>
                  <th className="py-3.5 px-4 text-center w-36">Physical Count</th>
                  <th className="py-3.5 px-4 text-center">Variance</th>
                  <th className="py-3.5 px-5">Discrepancy Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const phys = counts[item.batch_id];
                  const physNum = phys === '' ? item.system_quantity : Number(phys) || 0;
                  const variance = physNum - item.system_quantity;

                  return (
                    <tr key={item.batch_id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-black text-navy-950 text-sm">{item.medicine_name}</div>
                        <div className="text-slate-500 text-[11px]">{item.composition}</div>
                      </td>

                      <td className="py-4 px-4 font-mono font-bold text-navy-900">
                        {item.batch_number}
                      </td>

                      <td className="py-4 px-4 text-center text-slate-600 font-semibold">
                        {item.expiry_date}
                      </td>

                      <td className="py-4 px-4 text-center">
                        <span className="font-black text-navy-950 text-sm">{item.system_quantity}</span>
                        <span className="text-[10px] text-slate-400 block">units in DB</span>
                      </td>

                      <td className="py-4 px-4 text-center">
                        <input
                          type="number"
                          min="0"
                          value={counts[item.batch_id] !== undefined ? counts[item.batch_id] : item.system_quantity}
                          onChange={(e) => handleCountChange(item.batch_id, e.target.value)}
                          className="w-24 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-black text-navy-950 text-center focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white"
                        />
                      </td>

                      <td className="py-4 px-4 text-center">
                        {variance === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-black">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Matched (0)
                          </span>
                        ) : variance < 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-800 border border-rose-200 rounded-lg text-xs font-black">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            Missing ({variance})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg text-xs font-black">
                            Excess (+{variance})
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5">
                        <input
                          type="text"
                          placeholder={variance !== 0 ? 'Enter reason for variance...' : 'No discrepancy'}
                          value={reasons[item.batch_id] || ''}
                          onChange={(e) => handleReasonChange(item.batch_id, e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-navy-950 focus:outline-hidden focus:bg-white"
                        />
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
