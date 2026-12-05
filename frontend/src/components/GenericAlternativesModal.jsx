import React, { useState, useEffect } from 'react';
import {
  X,
  Pill,
  Sparkles,
  TrendingDown,
  CheckCircle2,
  AlertTriangle,
  Building2,
  ChevronRight,
  ShieldCheck,
  Percent,
  RefreshCw
} from 'lucide-react';
import api from '../api/client';

export const GenericAlternativesModal = ({ isOpen, onClose, medicine, onSelectAlternative }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen || !medicine?.id) return;

    let isMounted = true;
    const fetchAlternatives = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/search/alternatives/${medicine.id}`);
        if (isMounted) {
          setData(res.data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.detail || 'Failed to find generic alternatives');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAlternatives();
    return () => {
      isMounted = false;
    };
  }, [isOpen, medicine?.id]);

  if (!isOpen || !medicine) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-teal-700 to-emerald-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm tracking-wide">Generic Medicine Alternative Finder</h3>
              <p className="text-[10px] text-teal-100">Bioequivalent Formulations & Cost Savings</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-teal-100 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clinical Disclaimer Banner */}
        <div className="bg-amber-50 border-b border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 flex-shrink-0">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="font-bold">MANDATORY CLINICAL NOTICE: </strong>
            {data?.clinical_disclaimer ||
              'Medicine substitution must be confirmed by a licensed pharmacist or registered medical practitioner. Active ingredient matches may vary in inactive excipients and release kinetics.'}
          </div>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Target Medicine Reference Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  Current Selection
                </span>
                <span className="text-xs font-bold text-navy-950">{medicine.name}</span>
                {medicine.strength && (
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.2 rounded-md">
                    {medicine.strength}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                Formula: <strong className="text-navy-900">{medicine.composition}</strong> • Brand:{' '}
                {medicine.brand || 'Generic'}
              </p>
            </div>

            {data?.target_medicine?.min_price != null && (
              <div className="text-left sm:text-right flex-shrink-0">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Baseline Price</span>
                <span className="text-base font-black text-navy-950">
                  ₹{Number(data.target_medicine.min_price).toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {/* Body: Loading / Error / Results */}
          {loading ? (
            <div className="py-12 text-center space-y-3">
              <span className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin inline-block" />
              <p className="text-xs font-bold text-slate-600">
                Searching real-time inventory for bioequivalent alternatives...
              </p>
            </div>
          ) : error ? (
            <div className="p-6 text-center text-xs text-rose-700 bg-rose-50 rounded-2xl border border-rose-200">
              <p className="font-bold">{error}</p>
            </div>
          ) : !data?.alternatives || data.alternatives.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <Pill className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-navy-950">No exact generic alternatives in stock</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No matching alternative medicines share the exact formulation '{medicine.composition}'. You can subscribe for restock notifications or ask your pharmacist.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>FOUND {data.alternatives.length} BIOEQUIVALENT MATCH(ES)</span>
                <span className="text-teal-700 font-extrabold">Sorted by Cost Savings & Stock</span>
              </div>

              <div className="space-y-3">
                {data.alternatives.map((alt) => (
                  <div
                    key={alt.id}
                    className="p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl transition-all shadow-2xs space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-black text-navy-950 text-sm">{alt.name}</h4>
                          {alt.strength && (
                            <span className="text-xs font-extrabold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-md">
                              {alt.strength}
                            </span>
                          )}
                          {alt.savings_percent > 0 && (
                            <span className="text-[11px] font-black text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                              <TrendingDown className="w-3 h-3 text-emerald-600" />
                              Save {alt.savings_percent}%
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600">
                          Brand: <strong>{alt.brand || 'Generic'}</strong> • Active Salt: {alt.composition}
                        </p>
                      </div>

                      <div className="text-left sm:text-right flex-shrink-0">
                        {alt.min_price != null ? (
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">Price</span>
                            <span className="text-base font-black text-emerald-700">
                              ₹{alt.min_price.toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Price upon request</span>
                        )}
                        <span
                          className={`text-[11px] font-bold block mt-0.5 ${
                            alt.in_stock ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {alt.in_stock ? `✓ ${alt.total_stock} units in stock` : 'Out of stock'}
                        </span>
                      </div>
                    </div>

                    {/* Stocking Pharmacies for this alternative */}
                    {alt.pharmacies && alt.pharmacies.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Available at verified pharmacies:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {alt.pharmacies.map((p) => (
                            <div
                              key={p.pharmacy_id}
                              className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between text-xs"
                            >
                              <div>
                                <strong className="text-navy-950 block truncate max-w-[150px]">{p.name}</strong>
                                <span className="text-[10px] text-slate-500">
                                  {p.distance_km ? `${p.distance_km} km • ` : ''}₹{p.price.toFixed(2)}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  if (onSelectAlternative) {
                                    onSelectAlternative(alt, p);
                                  }
                                }}
                                className="px-2.5 py-1 bg-navy-900 hover:bg-emerald-600 text-white rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1"
                              >
                                <span>Reserve</span>
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
