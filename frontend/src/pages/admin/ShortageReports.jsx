import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  TrendingUp,
  AlertTriangle,
  Download,
  Filter,
  RefreshCw,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  Building2,
  CheckCircle2,
  BarChart3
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
import api from '../../api/client';

export const ShortageReports = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  // Mock regional analytics data based on PharmaPulse prediction engine
  const [regionStats] = useState([
    { region: 'Bengaluru Central', riskScore: 82, affectedSkus: 6, stockCoverDays: 4.2 },
    { region: 'Bengaluru East', riskScore: 64, affectedSkus: 4, stockCoverDays: 8.5 },
    { region: 'Bengaluru South', riskScore: 45, affectedSkus: 2, stockCoverDays: 14.1 },
    { region: 'Bengaluru North', riskScore: 30, affectedSkus: 1, stockCoverDays: 22.0 },
  ]);

  const [criticalSkus] = useState([
    { name: 'Paracetamol 650mg', category: 'Analgesics', deficitRate: '42%', severity: 'High', daysLeft: 3 },
    { name: 'Amoxicillin 500mg', category: 'Antibiotics', deficitRate: '38%', severity: 'High', daysLeft: 4 },
    { name: 'Azithromycin 500mg', category: 'Antibiotics', deficitRate: '27%', severity: 'Medium', daysLeft: 7 },
    { name: 'Insulin Glargine', category: 'Antidiabetic', deficitRate: '21%', severity: 'Medium', daysLeft: 9 },
    { name: 'Cetirizine 10mg', category: 'Antihistamines', deficitRate: '12%', severity: 'Low', daysLeft: 18 },
  ]);

  const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6'];

  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,Medicine,Category,DeficitRate,Severity,DaysLeft\n' +
      criticalSkus.map((s) => `${s.name},${s.category},${s.deficitRate},${s.severity},${s.daysLeft}`).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'pharmapulse-shortage-report.csv');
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
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200">
              AI Predictive Epidemiology
            </span>
            <span className="text-xs text-slate-400 font-medium">Supply Chain Vulnerability Audit</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            {t('menu.shortageReports', 'Network Shortage & Depletion Reports')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Predictive AI models analyzing regional disease surges, demand velocity, and retail stockout trajectories to advise buffer replenishment.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Export Report (CSV)</span>
          </button>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Network Risk Index</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-600">62.4</span>
            <span className="text-xs font-bold text-rose-700">Moderate Alert</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Based on 14-day demand forecast</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Critical SKUs (&lt;5d)</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-navy-900">2</span>
            <span className="text-xs font-bold text-amber-600">Paracetamol, Amox</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Immediate transfer recommended</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Average Stock Cover</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600">12.2</span>
            <span className="text-xs font-bold text-slate-600">Days</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Across 18 participating stores</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Prevented Stockouts</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-600">34</span>
            <span className="text-xs font-bold text-blue-700">Inter-store transfers</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Via automated redistribution</p>
        </div>
      </div>

      {/* Chart Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-black text-navy-900 text-base">Regional Vulnerability Heatmap</h2>
              <p className="text-xs text-slate-500">Shortage risk score comparison across district clusters</p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-600">
              Live AI Model
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionStats}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="region" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a192f',
                    borderRadius: '12px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="riskScore" fill="#059669" radius={[6, 6, 0, 0]} name="Risk Index (0-100)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-black text-navy-900 text-base mb-1">Recommended Directives</h2>
            <p className="text-xs text-slate-500 mb-4">Algorithmic mitigation actions</p>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 bg-rose-50 rounded-2xl border border-rose-200 text-rose-900 space-y-1">
                <span className="font-black text-[10px] uppercase text-rose-700 block">High Priority</span>
                <p className="font-bold">Inter-store transfer from East to Central</p>
                <p className="text-[11px] text-rose-800">
                  Apollo Store has 150 surplus units of Paracetamol expiring in 45 days. Transfer 60 units to MedPlus.
                </p>
              </div>

              <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 space-y-1">
                <span className="font-black text-[10px] uppercase text-amber-700 block">Procurement Advisory</span>
                <p className="font-bold">Issue PO for Amoxicillin 500mg</p>
                <p className="text-[11px] text-amber-800">
                  Regional wholesale distributor stock estimated at low replenishment capacity.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 font-medium">
              Calculated using Random Forest & XGBoost Ensemble
            </span>
          </div>
        </div>
      </div>

      {/* Critical SKUs Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="font-black text-navy-900 text-base">High Vulnerability Essential Medicines</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-400 uppercase tracking-wider text-[10px] font-black">
                <th className="py-3.5 px-5">Medicine Name</th>
                <th className="py-3.5 px-4">Therapeutic Category</th>
                <th className="py-3.5 px-4">Projected Deficit Rate</th>
                <th className="py-3.5 px-4">Days of Inventory Remaining</th>
                <th className="py-3.5 px-5 text-right">Risk Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {criticalSkus.map((sku, i) => (
                <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5 font-bold text-navy-900">{sku.name}</td>
                  <td className="py-3.5 px-4 text-slate-600">{sku.category}</td>
                  <td className="py-3.5 px-4 font-bold text-navy-900">{sku.deficitRate}</td>
                  <td className="py-3.5 px-4 font-bold text-rose-600">{sku.daysLeft} days</td>
                  <td className="py-3.5 px-5 text-right">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        sku.severity === 'High'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : sku.severity === 'Medium'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {sku.severity} Risk
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
