import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  PlusCircle,
  Calendar,
  Tag,
  Factory,
  Layers,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  FileText,
  Pill,
  RotateCcw,
  X,
  Check,
  TrendingUp,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import api from '../../api/client';

const DOSAGE_FORMS = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Injection',
  'Drops',
  'Cream',
  'Ointment',
  'Gel',
  'Inhaler',
  'Suspension',
  'Solution',
  'Powder',
  'Other'
];

const CATEGORIES = [
  'General',
  'Analgesic',
  'Antibiotic',
  'Antidiabetic',
  'Antihypertensive',
  'Antacid',
  'Antihistamine',
  'Antiviral',
  'Respiratory',
  'Cardiovascular',
  'Dermatological',
  'Gastrointestinal',
  'Neurological',
  'Ophthalmic',
  'Vitamins & Supplements',
  'Other'
];

export const AddMedicineBatch = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Medicine Information Fields (Unlimited Entry)
  const [medicineName, setMedicineName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [genericName, setGenericName] = useState('');
  const [composition, setComposition] = useState('');
  const [strength, setStrength] = useState('500mg');
  const [dosageForm, setDosageForm] = useState('Tablet');
  const [category, setCategory] = useState('General');
  const [manufacturer, setManufacturer] = useState('');
  const [requiresPrescription, setRequiresPrescription] = useState(true);
  const [coldChain, setColdChain] = useState(false);

  // Batch Information Fields
  const [batchNumber, setBatchNumber] = useState('');
  const [quantity, setQuantity] = useState(100);
  const [manufacturingDate, setManufacturingDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [purchasePrice, setPurchasePrice] = useState(18.5);
  const [sellingPrice, setSellingPrice] = useState(25.0);

  // Autocomplete assistance state (optional convenience, zero restriction)
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [catalogMedicines, setCatalogMedicines] = useState([]);
  const suggestionsRef = useRef(null);

  // Form State
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: null, message: '' });

  // Load registered catalog medicines for optional autocomplete suggestions
  const fetchCatalogMedicines = async () => {
    try {
      const res = await api.get('/medicines?limit=500');
      const list = Array.isArray(res.data) ? res.data : (res.data.items || []);
      setCatalogMedicines(list);
    } catch (err) {
      console.warn('Could not load suggestions catalogue:', err);
    }
  };

  useEffect(() => {
    fetchCatalogMedicines();
  }, []);

  // Real-time optional autocomplete assistance as user types Medicine Name
  useEffect(() => {
    if (!medicineName.trim() || medicineName.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const q = medicineName.trim().toLowerCase();
    const matched = catalogMedicines.filter(
      (m) =>
        m.name?.toLowerCase().includes(q) ||
        m.brand?.toLowerCase().includes(q) ||
        m.generic_name?.toLowerCase().includes(q)
    ).slice(0, 6);

    setSuggestions(matched);
    setShowSuggestions(matched.length > 0);
  }, [medicineName, catalogMedicines]);

  // Click outside to dismiss autocomplete dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // When user clicks a suggestion in autocomplete
  const handleSelectSuggestion = (med) => {
    setMedicineName(med.name || '');
    setBrandName(med.brand || '');
    setGenericName(med.generic_name || med.name || '');
    setComposition(med.composition || '');
    if (med.strength) setStrength(med.strength);
    if (med.dosage_form) setDosageForm(med.dosage_form);
    if (med.category) setCategory(med.category);
    if (med.brand) setManufacturer(med.brand);
    setShowSuggestions(false);
  };

  // Reset form to clean initial state
  const handleResetForm = () => {
    setMedicineName('');
    setBrandName('');
    setGenericName('');
    setComposition('');
    setStrength('500mg');
    setDosageForm('Tablet');
    setCategory('General');
    setManufacturer('');
    setRequiresPrescription(true);
    setColdChain(false);
    setBatchNumber('');
    setQuantity(100);
    setManufacturingDate('');
    setExpiryDate('');
    setPurchasePrice(18.5);
    setSellingPrice(25.0);
    setFeedback({ type: null, message: '' });
  };

  // Calculate live profit margin
  const marginPercentage =
    sellingPrice > 0 && purchasePrice > 0
      ? (((sellingPrice - purchasePrice) / sellingPrice) * 100).toFixed(1)
      : null;

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: null, message: '' });

    // Client-side validations
    if (!medicineName.trim()) {
      setFeedback({ type: 'error', message: 'Medicine name is required.' });
      return;
    }

    if (!batchNumber.trim()) {
      setFeedback({ type: 'error', message: 'Batch number is required.' });
      return;
    }

    if (!quantity || Number(quantity) <= 0) {
      setFeedback({ type: 'error', message: 'Batch quantity must be at least 1 unit.' });
      return;
    }

    if (!expiryDate) {
      setFeedback({ type: 'error', message: 'Expiry date is required.' });
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (expiryDate <= todayStr) {
      setFeedback({ type: 'error', message: 'Expiry date must be in the future.' });
      return;
    }

    if (manufacturingDate && manufacturingDate > todayStr) {
      setFeedback({ type: 'error', message: 'Manufacturing date cannot be in the future.' });
      return;
    }

    if (Number(purchasePrice) < 0 || Number(sellingPrice) < 0) {
      setFeedback({ type: 'error', message: 'Prices cannot be negative.' });
      return;
    }

    // Build payload for unified medicine & batch registration
    const payload = {
      medicine_id: null,
      medicine_name: medicineName.trim(),
      brand: brandName.trim() || medicineName.trim(),
      generic_name: genericName.trim() || medicineName.trim(),
      composition: composition.trim() || `${medicineName.trim()} formulation`,
      strength: strength.trim() || 'Standard',
      dosage_form: dosageForm,
      category: category,
      manufacturer: (manufacturer || 'Standard Pharma Labs').trim(),
      requires_prescription: Boolean(requiresPrescription),
      cold_chain: Boolean(coldChain),
      transferable: true,
      batch_number: batchNumber.trim().toUpperCase(),
      quantity: Number(quantity),
      manufacturing_date: manufacturingDate || null,
      expiry_date: expiryDate,
      purchase_price: Number(purchasePrice),
      selling_price: Number(sellingPrice),
    };

    setSubmitting(true);
    try {
      const res = await api.post('/inventory/batches', payload);
      const savedMedicineName = res.data?.medicine?.name || medicineName || 'Medicine';

      setFeedback({
        type: 'success',
        message: `Batch "${batchNumber.toUpperCase()}" for ${savedMedicineName} successfully registered in inventory!`,
      });

      // Clear batch fields
      setBatchNumber('');
      setManufacturingDate('');
      setExpiryDate('');

      setTimeout(() => {
        navigate('/pharmacy/inventory');
      }, 1500);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setFeedback({
        type: 'error',
        message: typeof detail === 'string' ? detail : 'Failed to register medicine batch. Please check form fields.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 font-sans">
      {/* Top Breadcrumb & Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
            <Link to="/pharmacy/inventory" className="hover:text-navy-900 flex items-center gap-1 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Inventory</span>
            </Link>
            <span>/</span>
            <span className="text-navy-950 font-bold">Add New Medicine & Batch</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-navy-950 tracking-tight">
            Add New Medicine & Batch
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
            Register any medicine and its initial batch details together in a single form, or import supplier bills via OCR.
          </p>
          <p className="text-xs text-emerald-700 font-semibold mt-1">
            💡 <strong>How to use:</strong> Fill in the medicine details (with optional autocomplete assistance), enter the batch lot number, expiration date, and prices, then click <em>'Save Medicine & Batch'</em>.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <Link
            to="/pharmacy/ocr"
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-600" />
            <span>Scan Invoice (OCR)</span>
          </Link>
          <Link
            to="/pharmacy/inventory"
            className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-colors"
          >
            Cancel
          </Link>
        </div>
      </div>

      {/* Two-Tab Entry Mode Selector (Exactly 2 Options) */}
      <div className="bg-slate-100 p-1.5 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-1.5 border border-slate-200/80">
        {/* Tab 1: Add New Medicine & Batch (Active) */}
        <button
          type="button"
          className="py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 bg-white text-navy-950 shadow-xs border border-slate-200/50 cursor-default"
        >
          <PlusCircle className="w-4 h-4 text-emerald-600" />
          <span>Add New Medicine & Batch</span>
          <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200 ml-1">
            Manual Entry
          </span>
        </button>

        {/* Tab 2: OCR Invoice Import */}
        <Link
          to="/pharmacy/ocr"
          className="py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 text-slate-600 hover:text-navy-950 hover:bg-white/60 transition-all"
        >
          <FileText className="w-4 h-4 text-purple-600" />
          <span>OCR Invoice Import</span>
          <span className="text-[10px] bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded-full border border-purple-200 ml-1">
            AI Scan
          </span>
        </Link>
      </div>

      {/* Status Feedback Notification */}
      {feedback.message && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          )}
          <span className="font-semibold">{feedback.message}</span>
        </div>
      )}

      {/* Main Unified Entry Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* =========================================================================
            SECTION 1: MEDICINE INFORMATION
           ========================================================================= */}
        <div className="bg-white rounded-2xl p-5 sm:p-7 border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs border border-emerald-100">
                1
              </div>
              <div>
                <h2 className="text-sm font-bold text-navy-950">Medicine Information</h2>
                <p className="text-[11px] text-slate-500">
                  Enter any medicine name and specifications. Newly entered medicines are saved and indexed across PharmaPulse.
                </p>
              </div>
            </div>

            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
              Unlimited Entry
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Medicine Name with Autocomplete Assistance */}
            <div className="sm:col-span-2 relative" ref={suggestionsRef}>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Medicine Name *
              </label>
              <div className="relative">
                <Pill className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Paracetamol, Augmentin, Rosuvastatin, Azithromycin"
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  onFocus={() => {
                    if (suggestions.length > 0) setShowSuggestions(true);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-950 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              {/* Optional suggestions popup */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden text-xs">
                  <div className="p-2 bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500 flex items-center justify-between">
                    <span>Similar Registered Medicines (Click to autofill)</span>
                    <button
                      type="button"
                      onClick={() => setShowSuggestions(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                    {suggestions.map((sug) => (
                      <button
                        key={sug.id}
                        type="button"
                        onClick={() => handleSelectSuggestion(sug)}
                        className="w-full p-2.5 text-left hover:bg-emerald-50/60 flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div>
                          <span className="font-bold text-navy-950">{sug.name}</span>
                          <span className="text-slate-500 text-[11px] ml-1.5">
                            ({sug.strength || 'Standard'}) • {sug.brand || 'Generic'}
                          </span>
                        </div>
                        <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-semibold border border-emerald-200">
                          Autofill
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Brand Name */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Brand Name <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Dolo-650, Calpol"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Generic Name */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Generic Name (INN) <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Paracetamol, Amoxicillin"
                value={genericName}
                onChange={(e) => setGenericName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Composition */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Composition / Active Ingredients
              </label>
              <input
                type="text"
                placeholder="e.g. Each uncoated tablet contains Paracetamol IP 650mg"
                value={composition}
                onChange={(e) => setComposition(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Strength */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Strength / Dosage *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 650mg, 500mg, 10ml, 5mg/ml"
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Dosage Form */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Dosage Form *
              </label>
              <select
                value={dosageForm}
                onChange={(e) => setDosageForm(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-950 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {DOSAGE_FORMS.map((df) => (
                  <option key={df} value={df}>{df}</option>
                ))}
              </select>
            </div>

            {/* Medicine Category */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Medicine Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-950 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Manufacturer */}
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Manufacturer *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Cipla Ltd, Micro Labs, Sun Pharma"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Checkboxes */}
            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-6 pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={requiresPrescription}
                  onChange={(e) => setRequiresPrescription(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                />
                <span>Schedule H / Prescription Required</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={coldChain}
                  onChange={(e) => setColdChain(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <span>Cold-Chain Storage (2°C – 8°C)</span>
              </label>
            </div>
          </div>
        </div>

        {/* =========================================================================
            SECTION 2: BATCH & INVENTORY DETAILS
           ========================================================================= */}
        <div className="bg-white rounded-2xl p-5 sm:p-7 border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs border border-blue-100">
                2
              </div>
              <div>
                <h2 className="text-sm font-bold text-navy-950">Batch & Lot Information</h2>
                <p className="text-[11px] text-slate-500">
                  Record manufacturing lot, FEFO expiry date, stock quantities, and pricing.
                </p>
              </div>
            </div>

            {marginPercentage && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{marginPercentage}% Margin</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Batch Number */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Batch / Lot Number *
              </label>
              <div className="relative">
                <Tag className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. BCH-2026-X01"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value.toUpperCase())}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold uppercase focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Batch Quantity */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Batch Quantity (Units) *
              </label>
              <div className="relative">
                <Layers className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  required
                  min={1}
                  max={1000000}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Manufacturing Date */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Manufacturing Date (Mfg) <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  value={manufacturingDate}
                  onChange={(e) => setManufacturingDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Expiry Date */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Expiry Date (Exp) *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  required
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Purchase Price */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Purchase Price (₹ per unit) *
              </label>
              <div className="relative">
                <span className="text-slate-400 font-bold absolute left-3.5 top-1/2 -translate-y-1/2 text-xs">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Selling Price / MRP */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Selling Price / MRP (₹ per unit) *
              </label>
              <div className="relative">
                <span className="text-slate-400 font-bold absolute left-3.5 top-1/2 -translate-y-1/2 text-xs">₹</span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================================
            SECTION 3: FORM ACTIONS
           ========================================================================= */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleResetForm}
              className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Form</span>
            </button>
            <Link
              to="/pharmacy/inventory"
              className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-navy-950 transition-colors"
            >
              Cancel
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Save Medicine & Register Batch</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddMedicineBatch;
