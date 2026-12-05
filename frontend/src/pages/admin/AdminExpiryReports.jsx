import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  Calendar,
  AlertTriangle,
  Download,
  Clock,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  TrendingDown,
  Building2
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export const AdminExpiryReports = () => {
  const { t } = useTranslation();

  const [categoryWaste] = useState([
    { name: 'Antibiotics', valueAtRisk: 42500, units: 310 },
    { name: 'Cardiovascular', valueAtRisk: 28400, units: 140 },
    { name: 'Analgesics', valueAtRisk: 14200, units: 580 },
    { name: 'Dermatology', valueAtRisk: 9800, units: 85 },
    { name: 'Antidiabetic', valueAtRisk: 22100, units: 95 },
  ]);

  const [preventionMetrics] = useState({
    totalWasteSavedINR: 184500,
    unitsTransferred: 1420,
    writeOffsAvoided: 88.4,
    unclaimedWasteINR: 23400,
  });

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444'];

  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,Category,ValueAtRiskINR,UnitsAtRisk\n' +
      categoryWaste.map((c) => `${c.name},${c.valueAtRisk},${c.units}`).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'pharmapulse-expiry-waste-report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
              Sustainability & Fiscal Ledger
            </span>
            <span className="text-xs text-slate-400 font-medium">Pharmaceutical Waste Mitigation</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            {t('menu.expiryReports', 'Network Expiry Waste & Mitigation Reports')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Audit inventory batches nearing statutory shelf-life limits, quantify fiscal value at risk, and measure the impact of inter-pharmacy dynamic transfers.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          <span>Export Expiry Audit (CSV)</span>
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Financial Waste Averted</span>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-emerald-600">₹{preventionMetrics.totalWasteSavedINR.toLocaleString()}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Saved via dynamic redistribution</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Mitigation Success Rate</span>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-navy-900">{preventionMetrics.writeOffsAvoided}%</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Of near-expiry stock successfully dispensed</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Transferred Dose Units</span>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-blue-600">{preventionMetrics.unitsTransferred}</span>
            <span className="text-xs font-bold text-slate-500">units</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Across 18 participating stores</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Current Value At Risk</span>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-black text-amber-600">₹{preventionMetrics.unclaimedWasteINR.toLocaleString()}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Expiring within ≤30 days</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-black text-navy-900 text-base">Value at Risk by Therapeutic Category</h2>
              <p className="text-xs text-slate-500">Total financial value (₹) of inventory batches expiring in ≤60 days</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryWaste}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  formatter={(val) => `₹${val.toLocaleString()}`}
                  contentStyle={{
                    backgroundColor: '#0a192f',
                    borderRadius: '12px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="valueAtRisk" fill="#059669" radius={[6, 6, 0, 0]} name="Value at Risk (₹)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-black text-navy-900 text-base mb-1">Waste Mitigation Breakdown</h2>
            <p className="text-xs text-slate-500 mb-4">Volume distribution by category</p>

            <div className="space-y-3">
              {categoryWaste.map((cat, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-md"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <span className="font-bold text-navy-900">{cat.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-navy-900">{cat.units} units</span>
                    <span className="text-[10px] text-slate-400 block">₹{cat.valueAtRisk.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 font-medium">
              Audited against CDSCO & State Drug Guidelines
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
