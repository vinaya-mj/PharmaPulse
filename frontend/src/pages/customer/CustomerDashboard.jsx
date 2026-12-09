import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  MapPin,
  ClipboardList,
  History,
  Bell,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Building2,
  Phone,
  CheckCircle2,
  Clock,
  ArrowRight,
  Package,
  Film,
  Pill,
  TrendingUp,
  Tag,
  Stethoscope,
  QrCode
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { TutorialModal } from '../../components/TutorialModal';

export const CustomerDashboard = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [requests, setRequests] = useState([]);
  const [nearbyPharmacies, setNearbyPharmacies] = useState([]);
  const [liveMedicines, setLiveMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [reqRes, pharmRes, medRes] = await Promise.allSettled([
          api.get('/customer/requests'),
          api.get('/pharmacies/nearby?lat=12.9716&lng=77.5946&radius_km=15'),
          api.get('/search/medicines?limit=8&in_stock_only=true&lat=12.9716&lng=77.5946')
        ]);

        if (reqRes.status === 'fulfilled') {
          setRequests(reqRes.value.data.slice(0, 4));
        }
        if (pharmRes.status === 'fulfilled') {
          setNearbyPharmacies(pharmRes.value.data.slice(0, 4));
        }
        if (medRes.status === 'fulfilled') {
          setLiveMedicines(medRes.value.data.results || []);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/search');
    }
  };

  return (
    <div className="space-y-6">
      {/* Clean Healthcare Welcome & Prominent Medicine Search */}
      <div className="bg-white border border-[#E5EAF0] rounded-2xl p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,43,77,0.04)]">
        <div className="max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#DDF5EE] border border-[#B5E8DD] rounded-full text-[12px] font-semibold text-[#066671]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#087F8C]" />
              <span>PharmaPulse Live Pharmacy Stock Network</span>
            </div>
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 h-8 bg-[#F7F9FC] hover:bg-[#EDF9F8] border border-[#E5EAF0] rounded-lg text-[12px] font-semibold text-[#172B4D] transition-colors cursor-pointer"
              title="Watch Customer Tutorial"
            >
              <Film className="w-3.5 h-3.5 text-[#087F8C]" />
              <span>Watch Tutorial</span>
            </button>
          </div>
          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[#172B4D]">
            Welcome back, {user?.full_name || 'Patient'}
          </h1>
          <p className="text-[14px] text-[#697586] leading-relaxed">
            Search verified pharmacy inventories in real time, compare prices and generic alternatives, and reserve medicines for pickup.
          </p>

          {/* Prominent Search Bar */}
          <form onSubmit={handleQuickSearch} className="pt-2 flex flex-col sm:flex-row gap-2.5 max-w-2xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#697586] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any brand, generic formula, or category..."
                className="w-full h-11 pl-10 pr-4 bg-[#F7F9FC] focus:bg-white border border-[#E5EAF0] rounded-xl text-[14px] text-[#202938] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#087F8C]/20 focus:border-[#087F8C] transition-colors"
              />
            </div>
            <button
              type="submit"
              className="px-5 h-11 bg-[#087F8C] hover:bg-[#066671] text-white rounded-xl text-[14px] font-semibold shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer flex-shrink-0"
            >
              <span>{t('menu.searchMedicines', 'Search Medicine')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Quick Action Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Link
          to="/customer/prescription-analyzer"
          className="bg-white p-4 sm:p-5 rounded-xl border border-[#E5EAF0] shadow-[0_1px_2px_rgba(23,43,77,0.04)] hover:border-[#087F8C]/50 transition-colors group flex flex-col justify-between"
        >
          <div className="w-10 h-10 rounded-lg bg-[#DDF5EE] flex items-center justify-center text-[#087F8C] mb-3">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#172B4D] text-[14px]">Prescription Analyzer</h3>
            <p className="text-[12px] text-[#697586] mt-0.5">Scan & verify prescriptions</p>
          </div>
        </Link>

        <Link
          to="/search"
          className="bg-white p-4 sm:p-5 rounded-xl border border-[#E5EAF0] shadow-[0_1px_2px_rgba(23,43,77,0.04)] hover:border-[#087F8C]/50 transition-colors group flex flex-col justify-between"
        >
          <div className="w-10 h-10 rounded-lg bg-[#DDF5EE] flex items-center justify-center text-[#087F8C] mb-3">
            <Search className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#172B4D] text-[14px]">Search Medicines</h3>
            <p className="text-[12px] text-[#697586] mt-0.5">Find live pharmacy stock</p>
          </div>
        </Link>

        <Link
          to="/customer/nearby"
          className="bg-white p-4 sm:p-5 rounded-xl border border-[#E5EAF0] shadow-[0_1px_2px_rgba(23,43,77,0.04)] hover:border-[#087F8C]/50 transition-colors group flex flex-col justify-between"
        >
          <div className="w-10 h-10 rounded-lg bg-[#EEF2F8] flex items-center justify-center text-[#172B4D] mb-3">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#172B4D] text-[14px]">Nearby Stores</h3>
            <p className="text-[12px] text-[#697586] mt-0.5">Licensed partner stores</p>
          </div>
        </Link>

        <Link
          to="/my-requests"
          className="bg-white p-4 sm:p-5 rounded-xl border border-[#E5EAF0] shadow-[0_1px_2px_rgba(23,43,77,0.04)] hover:border-[#087F8C]/50 transition-colors group flex flex-col justify-between"
        >
          <div className="w-10 h-10 rounded-lg bg-[#EEF2F8] flex items-center justify-center text-[#172B4D] mb-3">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#172B4D] text-[14px]">Pickup Holds & QR</h3>
            <p className="text-[12px] text-[#697586] mt-0.5">Dispensary pickup passes</p>
          </div>
        </Link>
      </div>

      {/* Live Connected Medicine Catalogue Showcase */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Pill className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-black text-navy-900 text-base">Live Pharmacy Medicine Showcase</h2>
              <p className="text-xs text-slate-500">
                Medicines currently stocked across verified partner pharmacies in your district
              </p>
            </div>
          </div>
          <Link
            to="/search"
            className="text-xs font-bold text-emerald-600 hover:text-emerald-800 flex items-center gap-1 self-start sm:self-auto"
          >
            <span>View Full Catalogue ({liveMedicines.length}+)</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-10 text-center text-slate-400 text-xs">
            <span className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-2" />
            <p>Syncing verified medicine inventory...</p>
          </div>
        ) : liveMedicines.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-500">
            <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-navy-900">No active stock reported yet</p>
            <p className="text-[11px] text-slate-400 mt-0.5">When pharmacy owners add batches, they appear here live.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {liveMedicines.slice(0, 8).map((item) => {
              const med = item.medicine;
              return (
                <Link
                  key={med.id}
                  to={`/search?q=${encodeURIComponent(med.name)}`}
                  className="p-4 bg-slate-50 hover:bg-emerald-50/40 rounded-2xl border border-slate-200/80 hover:border-emerald-300 transition-all card-hover group flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100 truncate">
                        {med.category || 'General'}
                      </span>
                      {med.min_price != null && (
                        <span className="text-xs font-black text-emerald-700">
                          ₹{med.min_price.toFixed(2)}
                        </span>
                      )}
                    </div>
                    <h3 className="font-black text-navy-900 text-sm group-hover:text-emerald-700 transition-colors truncate">
                      {med.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 line-clamp-1">
                      {med.composition}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/60 px-2 py-0.5 rounded-lg">
                      {med.total_stock} units in stock
                    </span>
                    <span className="text-slate-400 text-[11px] group-hover:text-emerald-700 font-semibold flex items-center gap-0.5">
                      Check Stores <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Two-Column Content: Recent Requests & Nearby Pharmacies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Medicine Requests */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-emerald-600" />
                <h2 className="font-black text-navy-900 text-base">Pickup Holds & Recent Requests</h2>
              </div>
              <Link to="/my-requests" className="text-xs font-bold text-emerald-600 hover:text-emerald-800 flex items-center gap-1">
                <span>View Holds</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="p-8 text-center text-slate-400 text-xs">Loading requests...</div>
            ) : requests.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                <Package className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-navy-900">No active medicine requests</p>
                <p className="text-[11px] text-slate-500">Search for a medicine in the catalogue and submit a reservation request.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((r) => (
                  <div key={r.id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-navy-900 text-xs">{r.medicine_name}</h4>
                      <p className="text-[11px] text-slate-500">
                        Qty: <strong>{r.requested_quantity}</strong> • {r.pharmacy_name || 'Partner Store'}
                      </p>
                    </div>
                    <StatusBadge status={r.status} size="xs" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100">
            <Link
              to="/customer/history"
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>View Medicine Request History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Verified Nearby Pharmacies */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
                <h2 className="font-black text-navy-900 text-base">Verified Partner Pharmacies</h2>
              </div>
              <Link to="/customer/nearby" className="text-xs font-bold text-emerald-600 hover:text-emerald-800 flex items-center gap-1">
                <span>Open Map</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="p-8 text-center text-slate-400 text-xs">Finding stores nearby...</div>
            ) : nearbyPharmacies.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-navy-900">No partner stores found nearby</p>
                <p className="text-[11px] text-slate-500">Pharmacies within your radius will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {nearbyPharmacies.map((p) => (
                  <div key={p.id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                    <div className="truncate pr-2">
                      <h4 className="font-bold text-navy-900 text-xs truncate">{p.name}</h4>
                      <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                        <span>{p.city} • {p.distance_km ? `${p.distance_km.toFixed(1)} km away` : 'Nearby'}</span>
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 whitespace-nowrap">
                      Verified Store
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100">
            <Link
              to="/customer/nearby"
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Explore Interactive Map</span>
              <MapPin className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        initialTab="customer"
      />
    </div>
  );
};
