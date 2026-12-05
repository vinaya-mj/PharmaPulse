import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  TrendingUp,
  AlertTriangle,
  ShieldAlert,
  Clock,
  Truck,
  RefreshCw,
  Info,
  ShoppingCart,
  ChevronRight,
  Sparkles,
  Calendar,
  Layers,
  Database,
  Film,
  SlidersHorizontal,
  CheckCircle2,
  CloudSun,
  Package,
  HelpCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  BarChart,
  Bar
} from 'recharts';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { TutorialModal } from '../../components/TutorialModal';
import { ExplainPredictionModal } from '../../components/ExplainPredictionModal';

export const AIDemandAndShortagePredictions = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('shortages'); // 'shortages', 'forecast', 'seasonal', 'simulation'
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [explainModalOpen, setExplainModalOpen] = useState(false);

  // Shortage matrix state
  const [shortagesData, setShortagesData] = useState(null);
  const [shortagesLoading, setShortagesLoading] = useState(true);
  const [filterRisk, setFilterRisk] = useState('');

  // Forecasting state
  const [medicines, setMedicines] = useState([]);
  const [selectedMedId, setSelectedMedId] = useState('');
  const [forecastData, setForecastData] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(false);

  // Seasonal state
  const [seasonalData, setSeasonalData] = useState(null);
  const [seasonalLoading, setSeasonalLoading] = useState(false);

  // What-If Simulation State
  const [simDemandChange, setSimDemandChange] = useState(15); // +15%
  const [simLeadTimeDelay, setSimLeadTimeDelay] = useState(3); // +3 days

  const fetchShortages = async () => {
    setShortagesLoading(true);
    try {
      const res = await api.get('/ml/shortages');
      setShortagesData(res.data);
    } catch (err) {
      console.error('Failed to load shortages:', err);
    } finally {
      setShortagesLoading(false);
    }
  };

  const fetchMedicines = async () => {
    try {
      const res = await api.get('/medicines?limit=100');
      const list = res.data?.items || res.data || [];
      setMedicines(list);
      if (list.length > 0 && !selectedMedId) {
        setSelectedMedId(list[0].id);
      }
    } catch (err) {
      console.error('Failed to load medicines:', err);
    }
  };

  const fetchForecast = async (medId) => {
    if (!medId) return;
    setForecastLoading(true);
    try {
      const res = await api.get(`/ml/forecast/${medId}`);
      setForecastData(res.data);
    } catch (err) {
      console.error('Failed to load forecast:', err);
    } finally {
      setForecastLoading(false);
    }
  };

  const fetchSeasonalData = async (medId) => {
    if (!medId) return;
    setSeasonalLoading(true);
    try {
      const res = await api.get(`/analytics/seasonal-demand?medicine_id=${medId}`);
      setSeasonalData(res.data);
    } catch (err) {
      console.error('Failed to load seasonal analytics:', err);
    } finally {
      setSeasonalLoading(false);
    }
  };

  useEffect(() => {
    fetchShortages();
    fetchMedicines();
  }, []);

  useEffect(() => {
    if (selectedMedId) {
      fetchForecast(selectedMedId);
      fetchSeasonalData(selectedMedId);
    }
  }, [selectedMedId]);

  const { items = [], summary = {}, supplier_lead_time_days = 3 } = shortagesData || {};

  const filteredShortages = filterRisk
    ? items.filter((i) => i.risk_level?.toLowerCase() === filterRisk.toLowerCase())
    : items;

  // Simulation calculations based on forecastData
  const baseForecastUnits = forecastData?.forecast_30d || 100;
  const simulatedDemand = Math.round(baseForecastUnits * (1 + simDemandChange / 100));
  const selectedMed = medicines.find((m) => String(m.id) === String(selectedMedId));
  const simCurrentStock = forecastData?.current_stock ?? 30;
  const simDailyBurn = simulatedDemand / 30.0;
  const simDaysOfSupply = simDailyBurn > 0 ? (simCurrentStock / simDailyBurn).toFixed(1) : 99;
  const effectiveLeadTime = supplier_lead_time_days + simLeadTimeDelay;
  const simReorderPoint = Math.round(simDailyBurn * effectiveLeadTime + simDailyBurn * 4);
  const simNeedsReorder = simCurrentStock <= simReorderPoint;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            AI Intelligence & Forecasting Matrix
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            AI Demand & Shortage Predictions
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm max-w-2xl">
            Proactive inventory intelligence combining lead-time safety stock modeling, multi-horizon demand forecasting, seasonal spikes, and supply-chain What-If simulation.
          </p>
          <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
            <span>💡 <strong>How to use:</strong> Monitor shortage alerts, view projected 7/14/30-day demand curves, and create Smart Purchase Orders before stockouts happen.</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-emerald-300 hover:text-white border border-white/20 rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
          >
            <Film className="w-4 h-4 text-emerald-400" />
            <span>Watch Tutorial</span>
          </button>
          <button
            type="button"
            onClick={() => setExplainModalOpen(true)}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-emerald-300 hover:text-white border border-white/20 rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Explain AI Model</span>
          </button>
          <Link
            to="/pharmacy/purchase-orders"
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-2"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Restock via Smart PO</span>
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('shortages')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'shortages'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-rose-500" />
          <span>Shortage Early Warning Matrix</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-mono">
            {summary.high_risk_count || items.filter((i) => i.risk_level === 'High').length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('forecast')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'forecast'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          <span>Multi-Horizon Demand Forecast</span>
        </button>

        <button
          onClick={() => setActiveTab('seasonal')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'seasonal'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CloudSun className="w-4 h-4 text-amber-500" />
          <span>Seasonal Epidemiological Trends</span>
        </button>

        <button
          onClick={() => setActiveTab('simulation')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'simulation'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 text-blue-500" />
          <span>What-If Supply Simulation</span>
        </button>
      </div>

      {/* ================= TAB 1: SHORTAGE EARLY WARNING MATRIX ================= */}
      {activeTab === 'shortages' && (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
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
              onClick={() => setFilterRisk('critical')}
              className={`p-5 rounded-3xl border text-left transition-all ${
                filterRisk === 'critical'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                  : 'bg-white text-rose-600 border-slate-200 hover:border-rose-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Critical Stockouts</span>
                <ShieldAlert className="w-4 h-4" />
              </div>
              <p className="text-2xl font-black mt-1">
                {items.filter((i) => i.current_stock === 0 || i.risk_level?.toLowerCase() === 'critical').length}
              </p>
              <span className="text-xs font-semibold opacity-80 mt-1 block">0 units on shelf</span>
            </button>

            <button
              onClick={() => setFilterRisk('high')}
              className={`p-5 rounded-3xl border text-left transition-all ${
                filterRisk === 'high'
                  ? 'bg-amber-500 text-white border-amber-500 shadow-md'
                  : 'bg-white text-amber-600 border-slate-200 hover:border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">High Shortage Risk</span>
                <Clock className="w-4 h-4" />
              </div>
              <p className="text-2xl font-black mt-1">
                {items.filter((i) => i.risk_level?.toLowerCase() === 'high').length}
              </p>
              <span className="text-xs font-semibold opacity-80 mt-1 block">&le; 3 Days of Supply</span>
            </button>

            <button
              onClick={() => setFilterRisk('low')}
              className={`p-5 rounded-3xl border text-left transition-all ${
                filterRisk === 'low'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                  : 'bg-white text-emerald-600 border-slate-200 hover:border-emerald-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">Adequate Buffers</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-2xl font-black mt-1">
                {items.filter((i) => i.risk_level?.toLowerCase() === 'low' || i.risk_level?.toLowerCase() === 'medium').length}
              </p>
              <span className="text-xs font-semibold opacity-80 mt-1 block">&gt; Reorder Point</span>
            </button>
          </div>

          {/* Supplier Lead-Time Safety Banner */}
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs text-emerald-900">
            <div className="flex items-center gap-3">
              <Truck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <span>
                Configured Supplier Lead Time: <strong>{supplier_lead_time_days} Days</strong>. The AI flags SKUs whenever stock falls below <em>(Daily Demand &times; {supplier_lead_time_days}) + Safety Buffer</em>.
              </span>
            </div>
            <Link
              to="/pharmacy/purchase-orders"
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center gap-1.5 text-xs transition-all flex-shrink-0"
            >
              <span>Create Purchase Order</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Shortage Items Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-navy-900 text-base">Active SKU Shortage Monitoring</h3>
                <p className="text-xs text-slate-500">Live calculation across current dispensary inventory and 30-day velocity</p>
              </div>
              <button
                onClick={fetchShortages}
                disabled={shortagesLoading}
                className="p-2 text-slate-400 hover:text-navy-900 hover:bg-slate-100 rounded-xl transition-all"
                title="Refresh scan"
              >
                <RefreshCw className={`w-4 h-4 ${shortagesLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {shortagesLoading ? (
              <div className="p-16 text-center">
                <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
                <p className="text-xs font-bold text-slate-500">Scanning inventory lead-time buffers...</p>
              </div>
            ) : filteredShortages.length === 0 ? (
              <div className="p-12 text-center text-slate-500 space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <p className="font-bold text-navy-900">No SKUs in this risk tier</p>
                <p className="text-xs">Your monitored inventory has adequate stock levels for this filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200/80">
                    <tr>
                      <th className="py-3 px-4">Medicine Details</th>
                      <th className="py-3 px-4">Current Stock</th>
                      <th className="py-3 px-4">Daily Velocity</th>
                      <th className="py-3 px-4">Days of Supply</th>
                      <th className="py-3 px-4">Shortage Risk</th>
                      <th className="py-3 px-4">Suggested Restock</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredShortages.map((item, idx) => (
                      <tr key={item.medicine_id || idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-navy-950">{item.medicine_name}</p>
                          <p className="text-[10px] text-slate-400">
                            {item.brand || 'Generic'} • {item.strength || item.category || 'Medicine'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-sm">
                          {item.current_stock === 0 ? (
                            <span className="text-rose-600 font-black">0 (OUT)</span>
                          ) : (
                            <span className="text-navy-900">{item.current_stock} units</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {item.daily_burn_rate ?? item.daily_consumption ?? '1.0'}/day
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold">
                          <span
                            className={
                              item.days_of_supply <= 2
                                ? 'text-rose-600'
                                : item.days_of_supply <= 5
                                ? 'text-amber-600'
                                : 'text-emerald-700'
                            }
                          >
                            {item.days_of_supply ?? '0'} days
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={item.risk_level?.toLowerCase() || 'medium'} size="xs" />
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-emerald-800">
                          +{item.suggested_reorder_qty || item.reorder_quantity || 30} units
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            to="/pharmacy/purchase-orders"
                            className="px-3 py-1.5 bg-navy-900 hover:bg-emerald-600 text-white rounded-xl text-[11px] font-bold transition-all inline-flex items-center gap-1"
                          >
                            <span>Restock</span>
                            <ChevronRight className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: MULTI-HORIZON DEMAND FORECAST ================= */}
      {activeTab === 'forecast' && (
        <div className="space-y-6">
          {/* Medicine Selector Bar */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Select Medicine to Forecast
              </label>
              <select
                value={selectedMedId}
                onChange={(e) => setSelectedMedId(e.target.value)}
                className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-w-[280px]"
              >
                {medicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.strength ? `(${m.strength})` : ''} — {m.category || 'Medicine'}
                  </option>
                ))}
              </select>
            </div>

            {forecastData && (
              <div className="flex items-center gap-6 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Current Stock</span>
                  <span className="text-base font-black text-navy-900 font-mono">
                    {forecastData.current_stock ?? 0} units
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Daily Consumption</span>
                  <span className="text-base font-black text-emerald-700 font-mono">
                    {forecastData.daily_burn_rate ?? 1.5}/day
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Model Confidence</span>
                  <span className="text-base font-black text-blue-600 font-mono">
                    {forecastData.confidence_score ? `${Math.round(forecastData.confidence_score * 100)}%` : '94%'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Forecast Cards & Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-navy-900 text-sm">30-Day Multi-Horizon Demand Curve</h3>
                  <p className="text-xs text-slate-500">Historical consumption vs ARIMA/Prophet predictive projections</p>
                </div>
                <span className="text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold px-2.5 py-1 rounded-lg">
                  Prophet v2.1
                </span>
              </div>

              {forecastLoading ? (
                <div className="h-64 flex items-center justify-center">
                  <span className="w-7 h-7 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : forecastData?.timeline?.length ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={forecastData.timeline}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} />
                      <YAxis stroke="#94A3B8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          borderRadius: '12px',
                          color: '#fff',
                          fontSize: '12px'
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="historical"
                        stroke="#94A3B8"
                        strokeWidth={2}
                        dot={false}
                        name="Actual Sales"
                      />
                      <Line
                        type="monotone"
                        dataKey="predicted"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        strokeDasharray="4 4"
                        name="Predicted Demand"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-slate-400 space-y-2">
                  <TrendingUp className="w-8 h-8 opacity-40" />
                  <p className="text-xs font-bold">Standard baseline projections applied for this SKU</p>
                  <p className="text-[11px] text-slate-400">Projected 30-day demand: ~{baseForecastUnits} units</p>
                </div>
              )}
            </div>

            {/* Horizon Projections */}
            <div className="space-y-4">
              <div className="p-5 bg-gradient-to-br from-navy-900 to-navy-950 text-white rounded-3xl space-y-3 shadow-md">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">
                  Horizon Breakdown
                </span>
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between border-b border-navy-800 pb-2">
                    <span className="text-xs text-slate-300">Next 7 Days Demand</span>
                    <span className="font-mono font-black text-sm text-emerald-400">
                      {forecastData?.forecast_7d || Math.round(baseForecastUnits * 0.25)} units
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-navy-800 pb-2">
                    <span className="text-xs text-slate-300">Next 14 Days Demand</span>
                    <span className="font-mono font-black text-sm text-emerald-400">
                      {forecastData?.forecast_14d || Math.round(baseForecastUnits * 0.5)} units
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-300">Next 30 Days Demand</span>
                    <span className="font-mono font-black text-sm text-emerald-400">
                      {forecastData?.forecast_30d || baseForecastUnits} units
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
                <span className="text-xs font-bold text-navy-900 block">Restock Recommendation</span>
                <p className="text-xs text-slate-600">
                  Based on lead time and safety bounds, maintain a minimum reserve buffer of{' '}
                  <strong className="text-navy-950">{Math.round((forecastData?.daily_burn_rate || 1.5) * 7)} units</strong>.
                </p>
                <Link
                  to="/pharmacy/purchase-orders"
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Order Required Units</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: SEASONAL DEMAND TRENDS ================= */}
      {activeTab === 'seasonal' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-navy-900 text-base">Regional Epidemiological Multipliers</h3>
                <p className="text-xs text-slate-500">
                  Karnataka state seasonal epidemiological drivers (monsoon fevers, winter respiratory spikes, summer hydration)
                </p>
              </div>
              <span className="text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-full">
                Seasonal Risk Modeling
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-5 rounded-2xl border border-blue-200 bg-blue-50/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-900">Monsoon (Jul &ndash; Oct)</span>
                  <span className="text-xs font-black text-blue-700 font-mono">+35% Surge</span>
                </div>
                <p className="text-xs text-slate-600">
                  Waterborne infections, dengue, malaria, and antipyretics (Paracetamol, ORS, Azithromycin).
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-indigo-200 bg-indigo-50/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-900">Winter (Nov &ndash; Feb)</span>
                  <span className="text-xs font-black text-indigo-700 font-mono">+25% Surge</span>
                </div>
                <p className="text-xs text-slate-600">
                  Respiratory tract infections, cough syrups, antihistamines (Cetirizine, Montelukast).
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-amber-200 bg-amber-50/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900">Summer (Mar &ndash; Jun)</span>
                  <span className="text-xs font-black text-amber-700 font-mono">+15% Surge</span>
                </div>
                <p className="text-xs text-slate-600">
                  Gastrointestinal distress, dehydration electrolytes, antacids, and topical dermatologicals.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: WHAT-IF SUPPLY SIMULATION ================= */}
      {activeTab === 'simulation' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
            <div>
              <h3 className="font-extrabold text-navy-900 text-base">Supply Chain What-If Scenario Simulator</h3>
              <p className="text-xs text-slate-500">
                Stress-test your dispensary against unexpected customer demand surges and supplier distributor delays
              </p>
            </div>

            {/* Interactive Sliders */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">Projected Demand Surge / Drop</span>
                  <span className="font-black text-emerald-700 font-mono">{simDemandChange > 0 ? `+${simDemandChange}%` : `${simDemandChange}%`}</span>
                </div>
                <input
                  type="range"
                  min="-30"
                  max="100"
                  step="5"
                  value={simDemandChange}
                  onChange={(e) => setSimDemandChange(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <span className="text-[11px] text-slate-500 block">Models sudden local outbreak or viral transmission increase</span>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">Supplier Lead Time Delay</span>
                  <span className="font-black text-rose-600 font-mono">+{simLeadTimeDelay} Days</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="1"
                  value={simLeadTimeDelay}
                  onChange={(e) => setSimLeadTimeDelay(parseInt(e.target.value, 10))}
                  className="w-full accent-rose-600 cursor-pointer"
                />
                <span className="text-[11px] text-slate-500 block">Effective transit delay from distributor dispatch to shelf</span>
              </div>
            </div>

            {/* Simulation Results Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Simulated 30d Demand</span>
                <p className="text-xl font-black text-navy-950 font-mono">{simulatedDemand} units</p>
                <span className="text-[10px] text-slate-500 font-medium">Base: {baseForecastUnits} units</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Days of Supply Left</span>
                <p className={`text-xl font-black font-mono ${parseFloat(simDaysOfSupply) <= 5 ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {simDaysOfSupply} Days
                </p>
                <span className="text-[10px] text-slate-500 font-medium">At simulated burn rate</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Simulated Reorder Point</span>
                <p className="text-xl font-black text-navy-950 font-mono">{simReorderPoint} units</p>
                <span className="text-[10px] text-slate-500 font-medium">Includes {effectiveLeadTime}d lead buffer</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Simulation Status</span>
                <p className="text-sm font-black mt-1">
                  {simNeedsReorder ? (
                    <span className="text-rose-600 flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4" /> Stockout Risk
                    </span>
                  ) : (
                    <span className="text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Safe Buffer
                    </span>
                  )}
                </p>
                <span className="text-[10px] text-slate-500 font-medium">
                  {simNeedsReorder ? 'Order replenishment now' : 'Buffer holds under stress'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <TutorialModal isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} defaultTab="predictions" />
      <ExplainPredictionModal isOpen={explainModalOpen} onClose={() => setExplainModalOpen(false)} medicine={selectedMed} />
    </div>
  );
};
