import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileCheck,
  Calendar,
  DollarSign,
  AlertOctagon,
  Printer,
  RefreshCw,
  Clock,
  Building2,
  Sparkles
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const PharmacyExpiryReport = () => {
  const { t } = useTranslation();
  const [warningDays, setWarningDays] = useState(30);
  const [reportData, setReportData] = useState(null);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const [repRes, batchRes] = await Promise.all([
        api.get(`/inventory/expiry-report?warning_days=${warningDays}`),
        api.get(`/inventory/batches?status=expiring_soon&warning_days=${warningDays}&page_size=100`),
      ]);
      setReportData(repRes.data);
      setBatches(batchRes.data.items || []);
    } catch (err) {
      console.error('Failed to load expiry report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [warningDays]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200">
              Regulatory Compliance & Audits
            </span>
            <span className="text-xs text-slate-400 font-medium">Loss Valuation Statements</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Expiry & Loss Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Generated audit statements summarizing stock nearing end-of-life and quarantined expired batches for statutory compliance and tax write-off planning.
          </p>
          <p className="text-xs text-emerald-700 font-semibold mt-1">
            💡 <strong>How to use:</strong> Select a horizon window (30, 60, or 90 days), inspect quarantined expired units and loss amounts, or click <em>'Print Report'</em> for physical filing.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-navy-900 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>Print Report</span>
          </button>
          <button
            onClick={fetchReport}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
            title="Refresh Report"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Warning Window Selector */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Select Horizon Window:
          </span>
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl text-xs font-bold">
            {[15, 30, 60, 90].map((d) => (
              <button
                key={d}
                onClick={() => setWarningDays(d)}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  warningDays === d
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-500 hover:text-navy-900'
                }`}
              >
                {d} Days
              </button>
            ))}
          </div>
        </div>

        {reportData && (
          <span className="text-xs text-slate-400">
            Generated on: <strong>{new Date(reportData.generated_on).toLocaleString()}</strong>
          </span>
        )}
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
            Total Batches Monitored
          </span>
          <p className="text-2xl font-black text-navy-900 mt-1">
            {reportData?.total_batches || 0}
          </p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
            Batches Expiring in &le; {warningDays} Days
          </span>
          <p className="text-2xl font-black text-amber-600 mt-1">
            {reportData?.batches_by_status?.expiring_soon || 0}
          </p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
            Purchase Value at Risk
          </span>
          <p className="text-2xl font-black text-rose-600 mt-1">
            ₹{reportData?.purchase_value_at_risk?.toLocaleString() || 0}
          </p>
        </div>
      </div>

      {/* Batches Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase">
              <tr>
                <th className="py-3.5 px-5">Medicine & Strength</th>
                <th className="py-3.5 px-4">Batch Number</th>
                <th className="py-3.5 px-4">Manufacturer</th>
                <th className="py-3.5 px-4">Units in Stock</th>
                <th className="py-3.5 px-4">Expiry Date</th>
                <th className="py-3.5 px-4">Days Left</th>
                <th className="py-3.5 px-5 text-right">Value at Risk (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <span className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-2" />
                    <p>Compiling expiry statement...</p>
                  </td>
                </tr>
              ) : batches.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    No batches expiring within {warningDays} days window.
                  </td>
                </tr>
              ) : (
                batches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-5 font-bold text-navy-900">
                      {b.medicine?.name} {b.medicine?.strength}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                      {b.batch_number}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">{b.manufacturer}</td>
                    <td className="py-3.5 px-4 font-black text-navy-900">{b.quantity}</td>
                    <td className="py-3.5 px-4 text-slate-700 font-semibold">
                      {new Date(b.expiry_date).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-extrabold text-amber-700">
                        {b.days_remaining != null ? `${b.days_remaining}d` : 'Soon'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-black text-navy-900">
                      ₹{((b.quantity || 0) * (b.purchase_price || 0)).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
