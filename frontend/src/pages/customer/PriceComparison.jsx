import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  DollarSign,
  Search,
  Building2,
  MapPin,
  Phone,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  Sparkles,
  ShieldCheck,
  Package,
  SlidersHorizontal,
  Calendar,
  X,
  ChevronRight,
  Pill,
  Award,
  Layers
} from 'lucide-react';
import api from '../../api/client';
import { QRCodeModal } from '../../components/QRCodeModal';

export const PriceComparison = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryId = searchParams.get('id');

  const [medicine, setMedicine] = useState(null);
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Sorting & Filtering
  const [sortBy, setSortBy] = useState('price_low'); // Default: lowest to highest
  const [inStockOnly, setInStockOnly] = useState(false);

  // Autocomplete search
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [catalogueSample, setCatalogueSample] = useState([]);

  // Reservation Modal
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [currentReservation, setCurrentReservation] = useState(null);

  // Fetch medicine and comparison pharmacies
  const fetchComparison = async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/search/medicines/${id}`);
      setMedicine(res.data.medicine);
      setPharmacies(res.data.pharmacies || []);
    } catch (err) {
      console.error('Failed to load comparison data:', err);
      setError(err.response?.data?.detail || 'Could not load pricing comparison.');
    } finally {
      setLoading(false);
    }
  };

  // Load popular catalogue sample if no medicine selected
  useEffect(() => {
    const fetchSample = async () => {
      try {
        const res = await api.get('/search/medicines?limit=8');
        setCatalogueSample(res.data?.results || []);
      } catch (err) {
        console.warn('Failed to load catalogue sample:', err);
      }
    };
    fetchSample();
  }, []);

  useEffect(() => {
    if (queryId) {
      fetchComparison(queryId);
    } else {
      setMedicine(null);
      setPharmacies([]);
    }
  }, [queryId]);

  // Autocomplete suggestions search
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/search/suggestions?q=${encodeURIComponent(searchQuery.trim())}&limit=6`);
        setSuggestions(res.data?.suggestions || []);
        setShowSuggestions(true);
      } catch (err) {
        console.warn('Suggestion search error:', err);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectMedicine = (medId) => {
    setSearchParams({ id: medId });
    setShowSuggestions(false);
    setSearchQuery('');
  };

  // Handle Quick Reservation
  const handleReserve = async (pharmacy) => {
    if (!medicine) return;
    try {
      const res = await api.post('/requests', {
        pharmacy_id: pharmacy.pharmacy_id,
        medicine_id: medicine.id,
        requested_quantity: 1,
        prescription_url: null,
      });

      setCurrentReservation({
        id: res.data.id,
        verification_code: res.data.verification_code || `REQ-${res.data.id}`,
        qr_code_svg: res.data.qr_code_svg,
        medicine_name: medicine.name,
        pharmacy_name: pharmacy.name,
        pharmacy_address: `${pharmacy.address || ''}, ${pharmacy.city || ''}`,
        quantity: 1,
        price: pharmacy.selling_price || 0,
        expires_at: new Date(Date.now() + 24 * 3600 * 1000).toLocaleString(),
      });
      setQrModalOpen(true);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to reserve at selected price.');
    }
  };

  // Filter and Sort Pharmacies
  const filteredPharmacies = pharmacies.filter((p) => {
    if (inStockOnly && (p.available_quantity || 0) <= 0) return false;
    return true;
  });

  const sortedPharmacies = [...filteredPharmacies].sort((a, b) => {
    const priceA = a.selling_price ?? 999999;
    const priceB = b.selling_price ?? 999999;

    if (sortBy === 'price_low') {
      return priceA - priceB;
    }
    if (sortBy === 'price_high') {
      return priceB - priceA;
    }
    if (sortBy === 'distance') {
      const distA = a.distance_km ?? 999999;
      const distB = b.distance_km ?? 999999;
      return distA - distB;
    }
    if (sortBy === 'stock') {
      return (b.available_quantity || 0) - (a.available_quantity || 0);
    }
    return priceA - priceB;
  });

  // Price analytics
  const validPrices = pharmacies.map((p) => p.selling_price).filter((p) => p != null && p > 0);
  const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : 0;
  const maxPrice = validPrices.length > 0 ? Math.max(...validPrices) : 0;
  const avgPrice = validPrices.length > 0 ? validPrices.reduce((a, b) => a + b, 0) / validPrices.length : 0;
  const maxSavings = maxPrice > minPrice ? maxPrice - minPrice : 0;
  const savingsPercent = maxPrice > 0 ? Math.round((maxSavings / maxPrice) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold mb-3">
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
            <span>Fair Price Transparency Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Verified Medicine Price Comparison
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed">
            Compare identical medicines across verified pharmacies sorted from lowest to highest price. Exact formula, strength, and dosage form verified to ensure fair comparisons.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <Link
            to="/search"
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/15 transition-all flex items-center gap-1.5"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Full Catalogue</span>
          </Link>
        </div>
      </div>

      {/* Medicine Selection Search Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs relative">
        <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-2">
          Select Medicine to Compare Prices
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type medicine name (e.g. Paracetamol, Dolo, Augmentin, Pantoprazole)..."
            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm font-semibold text-navy-950 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
          />

          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden divide-y divide-slate-100 max-h-72 overflow-y-auto">
              <div className="p-2.5 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                <span>Select for Comparison</span>
                <button type="button" onClick={() => setShowSuggestions(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {suggestions.map((sug) => (
                <button
                  key={sug.id}
                  type="button"
                  onClick={() => handleSelectMedicine(sug.id)}
                  className="w-full p-3 text-left hover:bg-emerald-50/70 transition-colors flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <span className="font-bold text-navy-950 text-xs sm:text-sm">{sug.name}</span>
                    <span className="text-slate-500 text-xs ml-2">({sug.strength || 'Standard'}) • {sug.brand || 'Generic'}</span>
                    <p className="text-[11px] text-slate-400 mt-0.5">{sug.composition}</p>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                    Compare
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Comparing live pricing across verified pharmacies...</p>
          <p className="text-xs text-slate-500 mt-1">Sorting verified store prices from lowest to highest</p>
        </div>
      )}

      {error && !loading && (
        <div className="p-6 bg-rose-50 text-rose-800 rounded-3xl border border-rose-200 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <div>
            <h4 className="font-bold">Price Comparison Error</h4>
            <p className="text-[11px] text-rose-700 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* =========================================================================
          ACTIVE PRICE COMPARISON VIEW
         ========================================================================= */}
      {medicine && !loading && (
        <div className="space-y-6">
          {/* Target Medicine Identity & Comparison Guarantee Banner */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-100">
                  <Pill className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-black text-navy-950">{medicine.name}</h2>
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                      {medicine.strength}
                    </span>
                    <span className="text-xs font-bold text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200">
                      {medicine.dosage_form || 'Tablet'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Brand: <strong className="text-slate-800">{medicine.brand || 'Generic'}</strong> • Formula: <strong className="text-slate-800">{medicine.composition}</strong>
                  </p>
                </div>
              </div>

              <Link
                to={`/customer/medicine-details?id=${medicine.id}`}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 self-start sm:self-auto"
              >
                <span>View Clinical Specifications</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Standardized Comparison Guarantee Pill */}
            <div className="p-3 bg-emerald-50/70 border border-emerald-200/60 rounded-2xl text-xs text-emerald-950 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <p className="text-[11px] text-emerald-900 leading-normal">
                <strong>Standardized Pack Comparison Guarantee:</strong> All prices below represent the exact same strength (<strong>{medicine.strength}</strong>), dosage form (<strong>{medicine.dosage_form || 'Tablet'}</strong>), and active ingredients.
              </p>
            </div>

            {/* Price Analytics Cards */}
            {validPrices.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="p-4 bg-emerald-50/80 rounded-2xl border border-emerald-200">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-0.5">
                    <Award className="w-3.5 h-3.5" />
                    <span>Lowest Price</span>
                  </div>
                  <span className="text-xl font-black text-emerald-800">₹{minPrice.toFixed(2)}</span>
                  <span className="text-[10px] text-emerald-600 block mt-0.5 font-medium">Best available deal</span>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                    Average Price
                  </span>
                  <span className="text-xl font-black text-navy-950">₹{avgPrice.toFixed(2)}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5 font-medium">Across {validPrices.length} stores</span>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                    Highest Price
                  </span>
                  <span className="text-xl font-black text-slate-700">₹{maxPrice.toFixed(2)}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">Maximum listed price</span>
                </div>

                <div className="p-4 bg-blue-50/80 rounded-2xl border border-blue-200">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-700 mb-0.5">
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>Potential Savings</span>
                  </div>
                  <span className="text-xl font-black text-blue-900">
                    {savingsPercent > 0 ? `${savingsPercent}%` : 'Standard'}
                  </span>
                  <span className="text-[10px] text-blue-700 block mt-0.5 font-semibold">
                    {maxSavings > 0 ? `Save up to ₹${maxSavings.toFixed(2)} / unit` : 'Uniform pricing across network'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Controls Bar: Sort & In-Stock Filter */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                />
                <span>Show In-Stock Stores Only</span>
              </label>

              <span className="text-slate-300">|</span>
              <span className="text-slate-500">
                Showing <strong>{sortedPharmacies.length}</strong> verified pharmacy listings
              </span>
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-bold text-slate-500">Sort By:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-navy-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="price_low">Price: Lowest to Highest (Recommended)</option>
                <option value="price_high">Price: Highest to Lowest</option>
                <option value="distance">Nearest Distance First</option>
                <option value="stock">Highest Stock Quantity</option>
              </select>
            </div>
          </div>

          {/* Sorted Pharmacy Comparison Cards */}
          <div className="space-y-3">
            {sortedPharmacies.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
                <Package className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="font-bold text-navy-950 text-sm">No Matching Pharmacy Offers</h4>
                <p className="text-xs text-slate-500">
                  {inStockOnly ? 'No stores currently have stock matching your filter. Try unchecking "In-Stock Only".' : 'No pharmacies currently list prices for this medicine.'}
                </p>
              </div>
            ) : (
              sortedPharmacies.map((p, idx) => {
                const isLowest = idx === 0 && sortBy === 'price_low' && validPrices.length > 1;
                const inStock = (p.available_quantity || 0) > 0;

                return (
                  <div
                    key={p.pharmacy_id}
                    className={`bg-white rounded-3xl p-5 border transition-all shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isLowest ? 'border-emerald-300 bg-emerald-50/20 shadow-sm' : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Building2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <h4 className="font-black text-navy-950 text-sm sm:text-base">{p.name}</h4>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded-md border border-emerald-200">
                          Verified Store
                        </span>
                        {isLowest && (
                          <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                            <Award className="w-3 h-3 text-emerald-700" />
                            <span>Lowest Price Offer</span>
                          </span>
                        )}
                      </div>

                      <p className="text-slate-500 text-xs flex items-center gap-1.5 flex-wrap">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{p.address}, {p.city}</span>
                        {p.distance_km != null && (
                          <span className="font-semibold text-slate-700">• {p.distance_km.toFixed(1)} km away</span>
                        )}
                        {p.contact_phone && (
                          <span className="text-slate-600 flex items-center gap-1 ml-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{p.contact_phone}</span>
                          </span>
                        )}
                      </p>

                      <div className="flex items-center gap-3 text-[11px] pt-0.5">
                        <span
                          className={`font-bold inline-flex items-center gap-1 ${
                            inStock ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {inStock ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{p.available_quantity} units available in stock</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>Currently out of stock</span>
                            </>
                          )}
                        </span>

                        {p.earliest_expiry && (
                          <span className="text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>Expires: {new Date(p.earliest_expiry).toLocaleDateString()}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-center flex-shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Verified Price
                        </span>
                        <span className="text-xl font-black text-navy-950">₹{p.selling_price?.toFixed(2)}</span>
                        <span className="text-[10px] text-slate-400 block font-medium">per unit</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleReserve(p)}
                        disabled={!inStock}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span>Reserve at this Price</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* When no medicine is selected: Showcase comparison cards */}
      {!medicine && !loading && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-black text-navy-950">Popular Medicines with Multiple Pharmacy Offers</h3>
              <p className="text-xs text-slate-500">Click any medicine to compare verified prices across nearby pharmacies.</p>
            </div>
            <Link to="/search" className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1">
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {catalogueSample.map((item) => {
              const med = item.medicine;
              return (
                <button
                  key={med.id}
                  type="button"
                  onClick={() => handleSelectMedicine(med.id)}
                  className="p-4 bg-slate-50 hover:bg-emerald-50/50 rounded-2xl border border-slate-200/80 hover:border-emerald-300 transition-all text-left flex flex-col justify-between group cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                        {med.category || 'General'}
                      </span>
                      {med.min_price != null && (
                        <span className="text-xs font-black text-emerald-700">₹{med.min_price.toFixed(2)}</span>
                      )}
                    </div>
                    <h4 className="font-black text-navy-950 text-sm group-hover:text-emerald-700 transition-colors">
                      {med.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{med.composition}</p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                    <span className="text-[11px] font-bold text-slate-600">
                      {med.pharmacies_count} stores
                    </span>
                    <span className="text-emerald-700 text-[11px] font-bold flex items-center gap-0.5">
                      <span>Compare</span>
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Reservation Modal */}
      {currentReservation && (
        <QRCodeModal
          isOpen={qrModalOpen}
          onClose={() => {
            setQrModalOpen(false);
            setCurrentReservation(null);
          }}
          reservation={currentReservation}
        />
      )}
    </div>
  );
};

export default PriceComparison;
