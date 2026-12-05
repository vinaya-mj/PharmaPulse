import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Pill,
  Search,
  Building2,
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Package,
  Layers,
  Tag,
  DollarSign,
  ChevronRight,
  Share2,
  Calendar,
  X,
  RefreshCw
} from 'lucide-react';
import api from '../../api/client';
import { QRCodeModal } from '../../components/QRCodeModal';
import { GenericAlternativesModal } from '../../components/GenericAlternativesModal';

export const MedicineDetails = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const queryId = searchParams.get('id');

  const [medicine, setMedicine] = useState(null);
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Autocomplete search state for selecting another medicine
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [popularMedicines, setPopularMedicines] = useState([]);

  // Reservation Modal
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [currentReservation, setCurrentReservation] = useState(null);

  // Generic Alternatives Modal
  const [alternativesModalOpen, setAlternativesModalOpen] = useState(false);
  const [selectedAltMedicine, setSelectedAltMedicine] = useState(null);

  // Load medicine details when ID changes
  const fetchMedicineDetails = async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/search/medicines/${id}`);
      setMedicine(res.data.medicine);
      setPharmacies(res.data.pharmacies || []);
    } catch (err) {
      console.error('Failed to load medicine details:', err);
      setError(err.response?.data?.detail || 'Could not find medicine details.');
    } finally {
      setLoading(false);
    }
  };

  // Load initial popular medicines if no ID is selected
  useEffect(() => {
    const fetchPopular = async () => {
      try {
        const res = await api.get('/search/medicines?limit=8');
        setPopularMedicines(res.data?.results || []);
      } catch (err) {
        console.warn('Failed to load catalogue preview:', err);
      }
    };
    fetchPopular();
  }, []);

  useEffect(() => {
    if (queryId) {
      fetchMedicineDetails(queryId);
    } else {
      setMedicine(null);
      setPharmacies([]);
    }
  }, [queryId]);

  // Autocomplete suggestions as user types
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

  // Handle Quick Hold / Reservation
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
        price: pharmacy.selling_price || medicine.min_price || 0,
        expires_at: new Date(Date.now() + 24 * 3600 * 1000).toLocaleString(),
      });
      setQrModalOpen(true);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to place reservation hold.');
    }
  };

  const getStatusBadge = (status, totalStock) => {
    if (totalStock > 0 || status === 'in_stock') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Available in Stock ({totalStock} units)</span>
        </span>
      );
    }
    if (status === 'low_stock') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-bold">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          <span>Low Stock ({totalStock} units)</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-800 border border-rose-200 rounded-full text-xs font-bold">
        <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
        <span>Currently Out of Stock</span>
      </span>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold mb-3">
            <Pill className="w-3.5 h-3.5 text-emerald-400" />
            <span>Comprehensive Clinical Directory</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Medicine Details & Pharmacy Stock
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed">
            Inspect verified pharmaceutical specifications, active ingredients, dosage forms, current manufacturer details, and live pharmacy availability.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <Link
            to="/search"
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/15 transition-all flex items-center gap-1.5"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search Catalogue</span>
          </Link>
        </div>
      </div>

      {/* Quick Search & Select Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs relative">
        <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-2">
          Find Any Registered Medicine
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type medicine name, brand, or formula (e.g. Dolo, Augmentin, Paracetamol)..."
            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm font-semibold text-navy-950 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
          />

          {/* Autocomplete Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden divide-y divide-slate-100 max-h-72 overflow-y-auto">
              <div className="p-2.5 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                <span>Matching Medicines</span>
                <button
                  type="button"
                  onClick={() => setShowSuggestions(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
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
                    <span className="text-slate-500 text-xs ml-2">
                      ({sug.strength || 'Standard'}) • {sug.brand || 'Generic'}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">{sug.composition}</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      sug.total_stock > 0
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {sug.total_stock > 0 ? `${sug.total_stock} in stock` : 'Out of stock'}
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
          <p className="text-sm font-bold text-navy-950">Loading verified medicine specifications...</p>
          <p className="text-xs text-slate-500 mt-1">Cross-referencing live batch inventories</p>
        </div>
      )}

      {error && !loading && (
        <div className="p-6 bg-rose-50 text-rose-800 rounded-3xl border border-rose-200 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <div>
            <h4 className="font-bold">Medicine Lookup Error</h4>
            <p className="text-[11px] text-rose-700 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* =========================================================================
          SELECTED MEDICINE DETAILS CARD
         ========================================================================= */}
      {medicine && !loading && (
        <div className="space-y-6">
          {/* Main Hero Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-100">
                    <Pill className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-navy-950 tracking-tight">
                      {medicine.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Brand: <strong className="text-slate-800">{medicine.brand || 'Generic'}</strong> • Category:{' '}
                      <strong className="text-slate-800">{medicine.category || 'General'}</strong>
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:items-end gap-1.5">
                {getStatusBadge(medicine.status, medicine.total_stock)}
                {medicine.min_price != null && (
                  <div className="text-left sm:text-right mt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Pharmacy Price Range
                    </span>
                    <span className="text-lg font-black text-emerald-700">
                      ₹{medicine.min_price.toFixed(2)}
                      {medicine.max_price && medicine.max_price > medicine.min_price && (
                        <span className="text-xs font-semibold text-slate-500"> - ₹{medicine.max_price.toFixed(2)}</span>
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Detailed Clinical Specification Grid */}
            <div>
              <h3 className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-3">
                Pharmaceutical & Composition Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Generic Name (INN)
                  </span>
                  <span className="font-bold text-navy-950">{medicine.generic_name || medicine.name}</span>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Strength / Concentration
                  </span>
                  <span className="font-bold text-navy-950">{medicine.strength || 'Standard'}</span>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Dosage Form
                  </span>
                  <span className="font-bold text-navy-950">{medicine.dosage_form || 'Tablet'}</span>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Manufacturer
                  </span>
                  <span className="font-bold text-navy-950">{medicine.manufacturer || medicine.brand || 'Standard Pharma Labs'}</span>
                </div>

                <div className="sm:col-span-2 lg:col-span-4 p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Active Formula / Composition
                  </span>
                  <span className="font-medium text-slate-800">{medicine.composition}</span>
                </div>
              </div>
            </div>

            {/* Regulatory & Storage Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
              {medicine.requires_prescription ? (
                <span className="text-[11px] font-bold text-rose-800 bg-rose-50 px-3 py-1 rounded-xl border border-rose-200 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>Schedule H / Prescription Required</span>
                </span>
              ) : (
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Over-The-Counter (OTC)</span>
                </span>
              )}

              {medicine.cold_chain && (
                <span className="text-[11px] font-bold text-blue-800 bg-blue-50 px-3 py-1 rounded-xl border border-blue-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Cold-Chain Regulated (2°C - 8°C)</span>
                </span>
              )}

              <Link
                to={`/customer/price-comparison?id=${medicine.id}`}
                className="ml-auto px-4 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200 transition-colors flex items-center gap-1.5"
              >
                <DollarSign className="w-3.5 h-3.5 text-emerald-700" />
                <span>Compare Prices Across Stores</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Available Verified Pharmacies Stocking This Medicine */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-navy-950">
                  Verified Pharmacies Stocking {medicine.name} ({pharmacies.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Real-time stock quantities and prices verified by licensed pharmacists.
                </p>
              </div>

              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 self-start sm:self-auto">
                {medicine.total_stock} Total Units Available
              </span>
            </div>

            {pharmacies.length === 0 ? (
              <div className="p-10 text-center bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                <Package className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="font-bold text-navy-950 text-sm">No Active Stock Reported in Stores</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  None of our verified partner pharmacies currently hold active stock of this medicine. You can search for bioequivalent generic alternatives.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAltMedicine(medicine);
                    setAlternativesModalOpen(true);
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md inline-flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Find Generic Alternatives</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden text-xs">
                {pharmacies.map((p) => (
                  <div
                    key={p.pharmacy_id}
                    className="p-4 sm:p-5 bg-white hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <h4 className="font-bold text-navy-950 text-sm">{p.name}</h4>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded-md border border-emerald-200">
                          Verified Store
                        </span>
                      </div>
                      <p className="text-slate-500 text-[11px] flex items-center gap-1.5 flex-wrap">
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
                      {p.earliest_expiry && (
                        <p className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>Batch Expiry: {new Date(p.earliest_expiry).toLocaleDateString()}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center flex-shrink-0">
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Price</span>
                        <span className="text-base font-black text-navy-950">₹{p.selling_price?.toFixed(2)}</span>
                        <span className="text-[10px] text-emerald-700 font-bold block">{p.available_quantity} units left</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleReserve(p)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Reserve</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* When no medicine is selected: Catalogue Showcase Grid */}
      {!medicine && !loading && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-black text-navy-950">Popular Catalogue Medicines</h3>
              <p className="text-xs text-slate-500">Select any medicine to view detailed clinical and inventory profiles.</p>
            </div>
            <Link to="/search" className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1">
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {popularMedicines.map((item) => {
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
                      {med.total_stock} units
                    </span>
                    <span className="text-emerald-700 text-[11px] font-bold flex items-center gap-0.5">
                      <span>Inspect</span>
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Reservation QR Modal */}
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

      {/* Generic Alternatives Modal */}
      {selectedAltMedicine && (
        <GenericAlternativesModal
          isOpen={alternativesModalOpen}
          onClose={() => {
            setAlternativesModalOpen(false);
            setSelectedAltMedicine(null);
          }}
          sourceMedicine={selectedAltMedicine}
          onSelectAlternative={(altMed) => {
            setAlternativesModalOpen(false);
            handleSelectMedicine(altMed.id);
          }}
        />
      )}
    </div>
  );
};

export default MedicineDetails;
