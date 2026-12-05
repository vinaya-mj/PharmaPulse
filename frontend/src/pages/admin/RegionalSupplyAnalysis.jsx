import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
  ArrowRightLeft,
  Building2,
  Package,
  Layers,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';

export const RegionalSupplyAnalysis = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchSupplyData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/regional-supply');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load regional supply analysis:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSupplyData();
  }, []);

  const regions = data?.regions || [];
  const chartData = regions.map((r) => ({
    name: r.district_name,
    stock: r.total_stock,
    demand: r.estimated_monthly_demand,
  }));

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-navy-950 via-slate-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded-full text-xs font-bold mb-3">
            <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
            Supply vs Demand Equilibrium
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Regional Supply vs Demand Analysis
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed">
            Compares on-hand regional inventory against multi-horizon consumption demands. Identifies supply deficit zones and surplus hubs to guide inter-district rebalancing transfers.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <button
            onClick={() => navigate('/admin/transfers')}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>Manage Stock Transfers</span>
          </button>
        </div>

        <div className="absolute right-0 top-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-3xl border border-rose-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-rose-100 text-rose-700 rounded-2xl">
            <TrendingDown className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Deficit Regions</span>
            <span className="text-2xl font-black text-rose-600">
              {data?.summary?.deficit_regions_count || 0}
            </span>
            <span className="text-[11px] text-slate-500 block">Requires inbound transfers</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-emerald-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-700 rounded-2xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Surplus Regions</span>
            <span className="text-2xl font-black text-emerald-600">
              {data?.summary?.surplus_regions_count || 0}
            </span>
            <span className="text-[11px] text-slate-500 block">Available transfer sources</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-blue-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-blue-100 text-blue-700 rounded-2xl">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Average Days of Supply</span>
            <span className="text-2xl font-black text-navy-950">
              {data?.summary?.average_days_of_supply || 28}d
            </span>
            <span className="text-[11px] text-slate-500 block">Network inventory coverage</span>
          </div>
        </div>
      </div>

      {/* Chart: Available Stock vs 30-Day Demand */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-navy-950 text-sm">
              Regional Inventory Balance: On-Hand Stock vs 30-Day Demand
            </h3>
            <p className="text-xs text-slate-400">Comparing regional medicine coverage across administrative districts</p>
          </div>
          <button
            onClick={fetchSupplyData}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
            title="Reload analysis"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>

        <div className="h-80 w-full">
          {loading ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              Loading regional supply vs demand figures...
            </div>
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f2744', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="stock" name="On-Hand Available Stock (Units)" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="demand" name="Estimated 30-Day Demand (Units)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              No regional data available yet.
            </div>
          )}
        </div>
      </div>

      {/* Regional Supply Breakdown Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h3 className="font-extrabold text-navy-950 text-sm">District Stock Coverage Breakdown</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-extrabold text-[10px]">
                <th className="py-3.5 px-5">District Name</th>
                <th className="py-3.5 px-4 text-center">Active Pharmacies</th>
                <th className="py-3.5 px-4 text-right">Available Stock</th>
                <th className="py-3.5 px-4 text-right">30d Demand</th>
                <th className="py-3.5 px-4 text-center">Coverage (Days)</th>
                <th className="py-3.5 px-4">Supply Balance Status</th>
                <th className="py-3.5 px-5">Inter-District Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {regions.map((reg) => {
                const isDeficit = reg.balance_status === 'deficit';
                const isSurplus = reg.balance_status === 'surplus';

                return (
                  <tr key={reg.district_name} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5 font-bold text-navy-950 text-sm">
                      {reg.district_name}
                    </td>

                    <td className="py-4 px-4 text-center font-bold text-navy-900">
                      {reg.pharmacy_count}
                    </td>

                    <td className="py-4 px-4 text-right font-black text-navy-950">
                      {reg.total_stock} <span className="text-slate-400 font-normal">units</span>
                    </td>

                    <td className="py-4 px-4 text-right font-bold text-slate-700">
                      {reg.estimated_monthly_demand} <span className="text-slate-400 font-normal">units</span>
                    </td>

                    <td className="py-4 px-4 text-center">
                      <span className="font-black text-navy-950 text-sm">{reg.days_of_supply}</span>
                      <span className="text-[10px] text-slate-400 block">days left</span>
                    </td>

                    <td className="py-4 px-4">
                      {isDeficit ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300">
                          <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
                          SUPPLY DEFICIT
                        </span>
                      ) : isSurplus ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                          SUPPLY SURPLUS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-300">
                          BALANCED
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-600 font-medium">{reg.recommendation}</span>
                        {isDeficit && (
                          <button
                            type="button"
                            onClick={() => navigate('/admin/transfers')}
                            className="px-2.5 py-1 bg-navy-900 hover:bg-emerald-600 text-white rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer flex-shrink-0"
                          >
                            <span>Transfer</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
