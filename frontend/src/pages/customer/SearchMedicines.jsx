import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  MapPin,
  Phone,
  Clock,
  AlertCircle,
  CheckCircle,
  Package,
  Send,
  Filter,
  ShieldCheck,
  Building2,
  Sparkles,
  ChevronRight,
  Info,
  Pill,
  RefreshCw,
  SlidersHorizontal,
  Tag,
  DollarSign,
  Calendar,
  X
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { QRCodeModal } from '../../components/QRCodeModal';
import { GenericAlternativesModal } from '../../components/GenericAlternativesModal';

// Leaflet custom icon fix for Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export const SearchMedicines = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');

  const [results, setResults] = useState([]);
  const [categories, setCategories] = useState([]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Autocomplete Suggestions
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchInputRef = useRef(null);
  const suggestionsBoxRef = useRef(null);

  // User Coordinates (Default to Bengaluru Central)
  const [userLat] = useState(12.9716);
  const [userLng] = useState(77.5946);

  // Request Modal State
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [requestQuantity, setRequestQuantity] = useState(1);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requestFeedback, setRequestFeedback] = useState(null);

  // QR Reservation Modal State
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [currentReservation, setCurrentReservation] = useState(null);

  // Generic Alternatives Modal State
  const [alternativesModalOpen, setAlternativesModalOpen] = useState(false);
  const [selectedAltMedicine, setSelectedAltMedicine] = useState(null);

  // Restock Notification Alert State
  const [subscribingRestock, setSubscribingRestock] = useState({});

  // Fetch dynamic categories on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get('/search/categories');
        if (res.data?.categories) {
          setCategories(res.data.categories);
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCategories();
  }, []);

  // Main search and catalogue fetch
  const handleSearch = async (searchStr = query, categoryFilter = selectedCategory, inStockFilter = inStockOnly, sortOption = sortBy) => {
    setLoading(true);
    setNotice('');
    setShowSuggestions(false);

    try {
      const params = new URLSearchParams();
      if (searchStr && searchStr.trim()) {
        params.set('q', searchStr.trim());
      }
      if (categoryFilter && categoryFilter !== 'All') {
        params.set('category', categoryFilter);
      }
      if (inStockFilter) {
        params.set('in_stock_only', 'true');
      }
      if (sortOption) {
        params.set('sort', sortOption);
      }
      if (userLat != null && userLng != null) {
        params.set('lat', String(userLat));
        params.set('lng', String(userLng));
      }
      params.set('limit', '100');

      const res = await api.get(`/search/medicines?${params.toString()}`);
      setResults(res.data.results || []);
      setNotice(res.data.notice || '');

      // Keep URL sync
      if (searchStr.trim()) {
        setSearchParams({ q: searchStr.trim() });
      } else {
        setSearchParams({});
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    handleSearch(urlQuery, 'All', false, 'relevance');
  }, []);

  // Debounced Autocomplete Suggestions
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/search/suggestions?q=${encodeURIComponent(query.trim())}&limit=8`);
        if (res.data?.suggestions) {
          setSuggestions(res.data.suggestions);
          setShowSuggestions(true);
        }
      } catch (err) {
        console.error('Failed to fetch suggestions:', err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  // Click outside listener for suggestions box
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        suggestionsBoxRef.current &&
        !suggestionsBoxRef.current.contains(e.target) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (sug) => {
    setQuery(sug.name);
    setShowSuggestions(false);
    handleSearch(sug.name, selectedCategory, inStockOnly, sortBy);
  };

  const handleCategoryClick = (catName) => {
    const newCat = catName === selectedCategory ? 'All' : catName;
    setSelectedCategory(newCat);
    handleSearch(query, newCat, inStockOnly, sortBy);
  };

  const handleInStockToggle = () => {
    const nextVal = !inStockOnly;
    setInStockOnly(nextVal);
    handleSearch(query, selectedCategory, nextVal, sortBy);
  };

  const handleSortChange = (newSort) => {
    setSortBy(newSort);
    handleSearch(query, selectedCategory, inStockOnly, newSort);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    handleSearch(query, selectedCategory, inStockOnly, sortBy);
  };

  const handleClearSearch = () => {
    setQuery('');
    setSelectedCategory('All');
    setInStockOnly(false);
    setSortBy('relevance');
    handleSearch('', 'All', false, 'relevance');
  };

  const openRequestModal = (pharmacy, medicine) => {
    setSelectedTarget({ pharmacy, medicine });
    setRequestQuantity(1);
    setRequestFeedback(null);
    setRequestModalOpen(true);
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!selectedTarget) return;
    setSubmittingRequest(true);
    try {
      const res = await api.post('/requests/reserve-qr', {
        pharmacy_id: selectedTarget.pharmacy.pharmacy_id,
        medicine_id: selectedTarget.medicine.id,
        quantity: parseInt(requestQuantity, 10),
      });

      setRequestFeedback({
        type: 'success',
        message: 'QR Reservation confirmed! Generating your digital pickup pass...',
      });

      setTimeout(() => {
        setRequestModalOpen(false);
        if (res.data?.reservation) {
          setCurrentReservation(res.data.reservation);
          setQrModalOpen(true);
        }
      }, 1000);
    } catch (err) {
      setRequestFeedback({
        type: 'error',
        message: err.response?.data?.detail || 'Failed to submit reservation. Please try again.',
      });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleSubscribeRestock = async (medicine) => {
    setSubscribingRestock((prev) => ({ ...prev, [medicine.id]: true }));
    try {
      const res = await api.post('/customer/restock-subscriptions', {
        medicine_id: medicine.id,
      });
      alert(res.data?.message || `Subscribed to restock alerts for ${medicine.name}!`);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to subscribe to restock alerts');
    } finally {
      setSubscribingRestock((prev) => ({ ...prev, [medicine.id]: false }));
    }
  };

  const handleOpenAlternatives = (medicine) => {
    setSelectedAltMedicine(medicine);
    setAlternativesModalOpen(true);
  };

  const handleSelectAlternative = (altMedicine, pharmacy) => {
    setSelectedTarget({
      medicine: altMedicine,
      pharmacy: {
        pharmacy_id: pharmacy.pharmacy_id,
        name: pharmacy.name,
        available_quantity: pharmacy.stock,
        selling_price: pharmacy.price,
      },
    });
    setRequestQuantity(1);
    setRequestFeedback(null);
    setRequestModalOpen(true);
  };

  const totalStockLocations = results.reduce((acc, r) => acc + (r.pharmacies?.length || 0), 0);
  const totalStockUnits = results.reduce((acc, r) => acc + (r.medicine.total_stock || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            Live Connected Pharmacy Inventory
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Dynamic Medicine Catalogue & Stock Search
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed">
            Real-time medicine catalogue directly synchronized with verified pharmacy inventories. Search by brand, generic formula, composition, or therapeutic category.
          </p>
        </div>

        {/* Live System Stats Badge */}
        <div className="relative z-10 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center gap-4 flex-shrink-0">
          <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl">
            <Package className="w-6 h-6" />
          </div>
          <div className="text-xs">
            <p className="text-slate-300 text-[10px] uppercase font-bold">Network Inventory</p>
            <p className="font-black text-white text-base">{totalStockUnits} Units In Stock</p>
            <p className="text-emerald-300 text-[11px] font-semibold">{totalStockLocations} Active Pharmacy Locations</p>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Main Interactive Search & Filter Bar */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-200 space-y-4 relative">
        <div className="flex flex-col sm:flex-row gap-3 relative">
          {/* Autocomplete Input Container */}
          <div className="relative flex-1" ref={searchInputRef}>
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => {
                if (suggestions.length > 0) setShowSuggestions(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setShowSuggestions(false);
                  handleSearch(query, selectedCategory, inStockOnly, sortBy);
                }
              }}
              placeholder="Search by Medicine Name, Brand, Generic Composition, or Category..."
              className="w-full pl-12 pr-10 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-navy-950 placeholder-slate-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  handleSearch('', selectedCategory, inStockOnly, sortBy);
                }}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-navy-900 transition-colors p-1"
                title="Clear query"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Live Autocomplete Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div
                ref={suggestionsBoxRef}
                className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden divide-y divide-slate-100 max-h-80 overflow-y-auto"
              >
                <div className="p-2.5 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                  <span>Database Suggestions ({suggestions.length})</span>
                  <span className="text-emerald-700 font-extrabold">Live Pharmacy Stock</span>
                </div>
                {suggestions.map((sug) => (
                  <button
                    key={sug.id}
                    type="button"
                    onClick={() => handleSelectSuggestion(sug)}
                    className="w-full p-3.5 text-left hover:bg-emerald-50/50 transition-colors flex items-center justify-between gap-3 group"
                  >
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-navy-950 text-sm group-hover:text-emerald-700 transition-colors truncate">
                          {sug.name}
                        </span>
                        {sug.strength && (
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold">
                            {sug.strength}
                          </span>
                        )}
                        {sug.requires_prescription && (
                          <span className="px-1.5 py-0.2 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[9px] font-bold">
                            Rx
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        Brand: <strong>{sug.brand || 'Generic'}</strong> • Formula: {sug.composition}
                      </p>
                    </div>

                    <div className="flex-shrink-0 text-right">
                      {sug.in_stock ? (
                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold inline-flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>{sug.total_stock} in stock</span>
                        </span>
                      ) : (
                        <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-lg text-[11px] font-bold">
                          Out of stock
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSearch(query, selectedCategory, inStockOnly, sortBy)}
              disabled={loading}
              className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Search</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="p-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-sm transition-all shadow-2xs border border-slate-200 cursor-pointer"
              title="Refresh live pharmacy inventory"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Dynamic Category Filter Pills */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="uppercase text-[10px] tracking-wider flex items-center gap-1.5">
              <Tag className="w-3 h-3 text-emerald-600" />
              Browse by Therapeutic Category:
            </span>
            {(query || selectedCategory !== 'All' || inStockOnly) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="text-xs text-emerald-700 hover:text-emerald-900 font-bold"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs">
            <button
              type="button"
              onClick={() => handleCategoryClick('All')}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
            >
              All Medicines ({results.length})
            </button>

            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => handleCategoryClick(cat.name)}
                  className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-emerald-50 hover:text-emerald-900 text-slate-700 border border-slate-200'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {cat.total_medicines}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls Bar: In-Stock Toggle & Sort Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={handleInStockToggle}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="font-bold text-slate-700">In-Stock Only</span>
            </label>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500">
              Showing <strong>{results.length}</strong> catalogue medicines
            </span>
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-bold text-slate-500">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="relevance">Relevance / In-Stock First</option>
              <option value="distance">Nearest Stores First</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="stock">Highest Stock Quantity</option>
              <option value="name">Medicine Name (A - Z)</option>
            </select>
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-xs text-amber-900">
          <Info className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Main Grid: Medicine Results (7 cols) + Geo Map (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Medicine Catalogue Cards */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-navy-900 flex items-center gap-2">
              <Pill className="w-4 h-4 text-emerald-600" />
              <span>Available Medicines in Network</span>
            </h2>
            <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full font-bold">
              {results.length} Medicines Found
            </span>
          </div>

          {loading ? (
            <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
              <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
              <p className="text-sm font-bold text-navy-900">Scanning verified pharmacy inventories...</p>
              <p className="text-xs text-slate-500 mt-1">Checking live stock and batch expiries</p>
            </div>
          ) : results.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
              <Package className="w-12 h-12 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-navy-900">
                {query ? `No medicines found matching "${query}"` : 'No medicines available in the catalogue'}
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No active stock was found matching your filter criteria. Try resetting filters or searching for another medicine.
              </p>
              <button
                type="button"
                onClick={handleClearSearch}
                className="mt-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors"
              >
                Browse Full Catalogue
              </button>
            </div>
          ) : (
            results.map((group) => {
              const med = group.medicine;
              const pharms = group.pharmacies || [];

              return (
                <div key={med.id} className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden transition-all hover:border-slate-300">
                  {/* Medicine Header Banner */}
                  <div className="bg-gradient-to-r from-slate-50 via-slate-50/70 to-white p-5 border-b border-slate-200">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0">
                            <Pill className="w-4 h-4" />
                          </div>
                          <h3 className="font-black text-navy-900 text-base">{med.name}</h3>
                          {med.strength && (
                            <span className="bg-emerald-100 text-emerald-900 text-xs font-extrabold px-2.5 py-0.5 rounded-lg border border-emerald-200">
                              {med.strength}
                            </span>
                          )}
                          {med.category && (
                            <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold px-2 py-0.5 rounded-lg">
                              {med.category}
                            </span>
                          )}
                          {med.requires_prescription && (
                            <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-lg">
                              Rx Required
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 pt-0.5">
                          Brand: <strong className="text-navy-900">{med.brand || 'Generic'}</strong> • Active Formula: <strong className="text-navy-900">{med.composition}</strong>
                        </p>
                      </div>

                      {/* Stock Status & Price Pill */}
                      <div className="flex sm:flex-col items-start sm:items-end justify-between sm:justify-start gap-1 text-right flex-shrink-0">
                        {med.min_price != null ? (
                          <div className="text-left sm:text-right">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Price Range</span>
                            <span className="text-base font-black text-emerald-700">
                              ₹{med.min_price.toFixed(2)}
                              {med.max_price && med.max_price > med.min_price && (
                                <span className="text-xs font-bold text-slate-500"> - ₹{med.max_price.toFixed(2)}</span>
                              )}
                            </span>
                          </div>
                        ) : null}

                        {med.total_stock > 0 ? (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold inline-flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{med.total_stock} units across {med.pharmacies_count} stores</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold inline-flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span>Out of Stock in All Stores</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quick Smart Actions: Details, Price Comparison, Generic Alternatives & Restock Alerts */}
                    <div className="px-5 py-2.5 bg-slate-100/60 border-b border-slate-200/80 flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          to={`/customer/medicine-details?id=${med.id}`}
                          className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Pill className="w-3.5 h-3.5 text-emerald-600" />
                          <span>View Details</span>
                        </Link>

                        <Link
                          to={`/customer/price-comparison?id=${med.id}`}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <DollarSign className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Compare Prices</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleOpenAlternatives(med)}
                          className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                          <span>Find Alternatives</span>
                        </button>

                        {med.total_stock <= 0 && (
                          <button
                            type="button"
                            onClick={() => handleSubscribeRestock(med)}
                            disabled={subscribingRestock[med.id]}
                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <span>🔔</span>
                            <span>{subscribingRestock[med.id] ? 'Activating...' : 'Notify When Restocked'}</span>
                          </button>
                        )}
                      </div>

                      <span className="text-[11px] text-slate-500 font-medium">
                        {pharms.length} verified {pharms.length === 1 ? 'store' : 'stores'} currently stocking
                      </span>
                    </div>
                  </div>

                  {/* List of Verified Pharmacies stocking this medicine */}
                  {pharms.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 bg-slate-50/50">
                      <p className="font-semibold text-slate-600">Currently not stocked in nearby approved stores.</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Licensed pharmacies can add this medicine through manual batch entry or invoice OCR.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {pharms.map((pharm) => (
                        <div
                          key={pharm.pharmacy_id}
                          className="p-4 sm:p-5 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-bold text-navy-950 text-sm">{pharm.name}</h4>
                              <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold px-2 py-0.5 rounded-md flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3 text-blue-600" />
                                Verified Pharmacy
                              </span>
                            </div>

                            <p className="text-xs text-slate-600 flex items-center gap-1.5 truncate">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                              <span className="truncate">{pharm.address}, {pharm.city}</span>
                            </p>

                            <div className="flex items-center gap-4 text-xs pt-1 flex-wrap">
                              {pharm.distance_km != null && (
                                <span className="text-emerald-700 font-extrabold">
                                  📍 {pharm.distance_km} km away
                                </span>
                              )}
                              {pharm.earliest_expiry && (
                                <span className="text-slate-500 flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-slate-400" />
                                  Exp: <strong>{pharm.earliest_expiry}</strong>
                                </span>
                              )}
                              <span className="text-slate-500 flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-400" />
                                {pharm.contact_phone || 'Available'}
                              </span>
                            </div>
                          </div>

                          {/* Price, Stock and Reserve Button */}
                          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 border-t sm:border-t-0 pt-3 sm:pt-0 flex-shrink-0">
                            <div className="flex items-center gap-4 sm:gap-2 sm:text-right">
                              {pharm.selling_price != null && (
                                <div>
                                  <span className="text-[10px] font-bold uppercase text-slate-400 block sm:hidden">Price</span>
                                  <span className="text-sm font-black text-emerald-800">
                                    ₹{pharm.selling_price.toFixed(2)}
                                  </span>
                                </div>
                              )}

                              <div>
                                <span className="text-[10px] font-bold uppercase text-slate-400 block sm:hidden">Available</span>
                                <span className="text-sm font-black text-navy-950">
                                  {pharm.available_quantity} <span className="text-xs font-normal text-slate-500">Units</span>
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => openRequestModal(pharm, med)}
                              className="px-4 py-2 bg-navy-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>Reserve Stock</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Right: Geographical Leaflet Map */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm p-4 space-y-3 sticky top-20">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-extrabold text-navy-900 text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>Live Pharmacy Location Map</span>
            </h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Interactive Network</span>
          </div>

          <div className="h-[460px] rounded-2xl overflow-hidden border border-slate-100">
            <MapContainer
              center={[userLat, userLng]}
              zoom={12}
              scrollWheelZoom={false}
              className="w-full h-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* User Center Location */}
              <Marker position={[userLat, userLng]}>
                <Popup>
                  <div className="text-xs font-bold text-navy-900 p-1">
                    📍 Your Search Location (Bengaluru)
                  </div>
                </Popup>
              </Marker>

              {/* Verified Pharmacy Pins */}
              {results.flatMap((r) =>
                (r.pharmacies || []).map((p) => {
                  const lat = Number(p.latitude);
                  const lng = Number(p.longitude);
                  if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
                  return (
                    <Marker key={`${r.medicine?.id || 'm'}-${p.pharmacy_id || Math.random()}`} position={[lat, lng]}>
                      <Popup>
                        <div className="text-xs p-1 space-y-1">
                          <p className="font-bold text-navy-900">{p.name || 'Verified Pharmacy'}</p>
                          <p className="text-slate-600">{p.address || ''}</p>
                          <p className="text-slate-700">
                            Medicine: <strong>{r.medicine?.name || ''}</strong>
                          </p>
                          <p className="text-emerald-700 font-extrabold">
                            Stock: {p.available_quantity || 0} Units • ₹{Number(p.selling_price || 0).toFixed(2)}
                          </p>
                          {p.distance_km != null && (
                            <p className="text-blue-700 font-semibold">{Number(p.distance_km).toFixed(1)} km away</p>
                          )}
                          {p.contact_phone && <p className="text-slate-500">📞 {p.contact_phone}</p>}
                        </div>
                      </Popup>
                    </Marker>
                  );
                })
              )}
            </MapContainer>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Map automatically reflects verified pharmacies with active, non-expired medicine batches.</span>
          </div>
        </div>
      </div>

      {/* Reservation Request Modal */}
      {requestModalOpen && selectedTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-navy-900 text-base flex items-center gap-2">
                <Send className="w-4 h-4 text-emerald-600" />
                Reserve Medicine Unit
              </h3>
              <button
                type="button"
                onClick={() => setRequestModalOpen(false)}
                className="text-slate-400 hover:text-navy-900 p-1"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2 text-xs">
              <p className="text-slate-500 uppercase tracking-wider font-bold text-[10px]">Medicine Target</p>
              <h4 className="font-black text-navy-900 text-sm">{selectedTarget.medicine.name}</h4>
              <p className="text-slate-600">
                Formula: {selectedTarget.medicine.composition} • Strength: {selectedTarget.medicine.strength}
              </p>
              <div className="pt-2 border-t border-slate-200 text-slate-700 flex justify-between">
                <span>Pharmacy: <strong>{selectedTarget.pharmacy.name}</strong></span>
                <span className="text-emerald-700 font-bold">In Stock: {selectedTarget.pharmacy.available_quantity}</span>
              </div>
            </div>

            {requestFeedback && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  requestFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {requestFeedback.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                )}
                <span>{requestFeedback.message}</span>
              </div>
            )}

            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                  Quantity Required
                </label>
                <input
                  type="number"
                  min="1"
                  max={Math.min(selectedTarget.pharmacy.available_quantity || 10, 20)}
                  value={requestQuantity}
                  onChange={(e) => setRequestQuantity(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Maximum reservation limit is {Math.min(selectedTarget.pharmacy.available_quantity || 10, 20)} units per request.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
                >
                  {submittingRequest ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Confirm Reservation</span>
                      <Send className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Pickup Pass Modal */}
      <QRCodeModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        reservation={currentReservation}
      />

      {/* Generic Medicine Alternatives Modal */}
      <GenericAlternativesModal
        isOpen={alternativesModalOpen}
        onClose={() => setAlternativesModalOpen(false)}
        medicine={selectedAltMedicine}
        onSelectAlternative={handleSelectAlternative}
      />
    </div>
  );
};
