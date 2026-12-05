import React, { useState, useEffect } from 'react';
import {
  MapPin,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Building2,
  Package,
  Layers,
  Flame,
  Search,
  Filter
} from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup, Marker } from 'react-leaflet';
import L from 'leaflet';
import api from '../../api/client';

export const ShortageHeatmap = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedRiskFilter, setSelectedRiskFilter] = useState('all');

  const fetchHeatmapData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/shortage-heatmap');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load shortage heatmap data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHeatmapData();
  }, []);

  const districts = data?.districts || [];
  const filteredDistricts = districts.filter((d) => {
    if (selectedRiskFilter === 'all') return true;
    return d.risk_level === selectedRiskFilter;
  });

  const getRiskColor = (level) => {
    switch (level) {
      case 'critical':
        return '#ef4444'; // Red
      case 'moderate':
        return '#f59e0b'; // Amber
      case 'safe':
      default:
        return '#10b981'; // Emerald
    }
  };

  const getRiskBadge = (level) => {
    switch (level) {
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            CRITICAL SHORTAGE
          </span>
        );
      case 'moderate':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-300">
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            MODERATE RISK
          </span>
        );
      case 'safe':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            ADEQUATE SUPPLY
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-navy-950 via-slate-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-full text-xs font-bold mb-3">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            Geographic Risk Intelligence
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Regional Medicine Shortage Heatmap
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed">
            Geospatial tracking of medicine stock availability across regional districts. Red, Yellow, and Green zones indicate local vulnerability to essential medicine stockouts.
          </p>
        </div>

        <button
          onClick={fetchHeatmapData}
          disabled={loading}
          className="relative z-10 px-5 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          <span>Refresh Heatmap</span>
        </button>

        <div className="absolute right-0 top-0 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Monitored Districts</span>
          <span className="text-2xl font-black text-navy-950 mt-1 block">
            {districts.length}
          </span>
          <span className="text-[11px] text-slate-500">Regional administrative areas</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-rose-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-rose-500 block">Critical Risk (Red)</span>
          <span className="text-2xl font-black text-rose-600 mt-1 block">
            {data?.summary?.critical_districts ?? 0}
          </span>
          <span className="text-[11px] text-slate-500">Urgent stock intervention needed</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-amber-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-amber-500 block">Moderate Risk (Yellow)</span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">
            {data?.summary?.moderate_districts ?? 0}
          </span>
          <span className="text-[11px] text-slate-500">Monitoring consumption burn</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-emerald-200 shadow-xs">
          <span className="text-[10px] uppercase font-bold text-emerald-600 block">Adequate Supply (Green)</span>
          <span className="text-2xl font-black text-emerald-600 mt-1 block">
            {data?.summary?.safe_districts ?? 0}
          </span>
          <span className="text-[11px] text-slate-500">Sufficient buffer stock</span>
        </div>
      </div>

      {/* Interactive Leaflet Map */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-extrabold text-navy-950 text-sm flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Live Geographic Heatmap Coordinates
          </h3>

          <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl text-xs font-bold">
            {['all', 'critical', 'moderate', 'safe'].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setSelectedRiskFilter(lvl)}
                className={`px-3 py-1.5 rounded-xl capitalize transition-all cursor-pointer ${
                  selectedRiskFilter === lvl
                    ? 'bg-white text-navy-950 shadow-xs'
                    : 'text-slate-500 hover:text-navy-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Map Canvas */}
        <div className="h-[460px] w-full rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative">
          <MapContainer
            center={[13.5, 76.5]}
            zoom={7}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {filteredDistricts.map((d) => {
              const lat = Number(d.latitude);
              const lng = Number(d.longitude);
              if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
              const color = getRiskColor(d.risk_level);
              return (
                <CircleMarker
                  key={d.district_name}
                  center={[lat, lng]}
                  radius={Math.max(14, Math.min(32, (Number(d.pharmacy_count) || 1) * 6))}
                  pathOptions={{
                    color: color,
                    fillColor: color,
                    fillOpacity: 0.5,
                    weight: 3,
                  }}
                >
                  <Popup>
                    <div className="text-xs p-1 space-y-1.5 font-sans min-w-[160px]">
                      <div className="flex items-center justify-between gap-2 border-b pb-1">
                        <strong className="text-navy-950 text-sm">{d.district_name}</strong>
                      </div>
                      <div>{getRiskBadge(d.risk_level)}</div>
                      <div className="text-slate-600 text-[11px] pt-1 space-y-0.5">
                        <p>Total Stock: <strong>{d.total_stock} Units</strong></p>
                        <p>Pharmacies: <strong>{d.pharmacy_count} Active</strong></p>
                        <p>Out-of-Stock SKUs: <strong className="text-rose-600">{d.out_of_stock_skus || 0}</strong></p>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>

        {/* Legend */}
        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between text-xs flex-wrap gap-3">
          <div className="flex items-center gap-4 text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-rose-500" /> Critical Shortage (&lt;10 Units / High Out-of-Stock)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-500" /> Moderate Risk (10–50 Units)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-500" /> Adequate Supply (&gt;50 Units)
            </span>
          </div>
          <span className="text-[11px] text-slate-400">Click any zone circle to view district metrics</span>
        </div>
      </div>

      {/* District Breakdown Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-extrabold text-navy-950 text-sm">District Breakdown & Metrics</h3>
          <span className="text-xs text-slate-500">{filteredDistricts.length} Districts Displayed</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-extrabold text-[10px]">
                <th className="py-3.5 px-5">District Name</th>
                <th className="py-3.5 px-4">Risk Classification</th>
                <th className="py-3.5 px-4 text-center">Active Pharmacies</th>
                <th className="py-3.5 px-4 text-right">On-Hand Stock</th>
                <th className="py-3.5 px-4 text-center">Out-of-Stock SKUs</th>
                <th className="py-3.5 px-5">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDistricts.map((d) => (
                <tr key={d.district_name} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5 font-bold text-navy-950 text-sm">
                    {d.district_name}
                  </td>
                  <td className="py-3.5 px-4">
                    {getRiskBadge(d.risk_level)}
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-navy-900">
                    {d.pharmacy_count}
                  </td>
                  <td className="py-3.5 px-4 text-right font-black text-navy-950">
                    {d.total_stock} <span className="text-slate-400 font-normal">units</span>
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-rose-600">
                    {d.out_of_stock_skus || 0}
                  </td>
                  <td className="py-3.5 px-5 text-slate-600 text-[11px]">
                    {d.risk_level === 'critical'
                      ? 'Dispatch inter-pharmacy inventory transfer or supplier replenishment'
                      : d.risk_level === 'moderate'
                      ? 'Monitor high-burn items and verify pending purchase orders'
                      : 'Maintain standard inventory buffer'}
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
