import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Info,
  CheckCircle2,
  TrendingUp,
  Clock,
  Layers,
  ArrowRight
} from 'lucide-react';
import api from '../api/client';

export const ExplainPredictionModal = ({ isOpen, onClose, medicineId, medicineName }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen || !medicineId) return;

    let isMounted = true;
    const fetchExplanation = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/analytics/prediction-explanations/${medicineId}`);
        if (isMounted) setData(res.data);
      } catch (err) {
        console.warn('Failed to load prediction explanation:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchExplanation();
    return () => {
      isMounted = false;
    };
  }, [isOpen, medicineId]);

  if (!isOpen) return null;

  const riskLevel = data?.risk_level || 'low';
  const factors = data?.factors || [];
  const recommendations = data?.actionable_recommendations || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-purple-900 via-indigo-900 to-navy-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm tracking-wide">AI Prediction Interpretability & Explanation</h3>
              <p className="text-[10px] text-purple-200">
                Transparent factor weighting & risk justification
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-purple-200 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Medicine & Risk Badge Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Analyzed Medicine
              </span>
              <h4 className="font-black text-navy-950 text-base">
                {data?.medicine_name || medicineName || 'Selected Medicine'}
              </h4>
              <p className="text-xs text-slate-500">
                Current Stock: <strong>{data?.current_stock ?? '--'}</strong> • Daily Burn Rate:{' '}
                <strong>{data?.daily_burn_rate ?? '--'} u/day</strong>
              </p>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Stockout Risk Level</span>
              {riskLevel === 'high' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                  HIGH RISK
                </span>
              ) : riskLevel === 'medium' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  MEDIUM RISK
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  LOW RISK
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center space-y-2">
              <span className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin inline-block" />
              <p className="text-xs font-bold text-slate-600">Calculating feature attributions & risk factors...</p>
            </div>
          ) : (
            <>
              {/* Factors Breakdown */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>PREDICTION FACTOR ATTRIBUTIONS</span>
                  <span>STANDARDIZED WEIGHT</span>
                </div>

                <div className="space-y-2.5">
                  {factors.map((f, i) => (
                    <div key={i} className="p-3 bg-white border border-slate-200 rounded-2xl shadow-2xs space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-navy-950 flex items-center gap-1.5">
                          <span>{f.factor_name}</span>
                          <span className="text-[10px] text-slate-400 font-normal">({f.weight_percent}%)</span>
                        </span>
                        <span className="font-black text-navy-900 font-mono text-[11px]">
                          Score: {f.impact_score}/100
                        </span>
                      </div>

                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            f.impact_score > 65
                              ? 'bg-rose-500'
                              : f.impact_score > 35
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(5, f.impact_score))}%` }}
                        />
                      </div>

                      <p className="text-[11px] text-slate-500">{f.observation}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actionable Recommendations */}
              <div className="p-4 bg-purple-50/70 border border-purple-200/80 rounded-2xl space-y-2 text-xs">
                <h4 className="font-black text-purple-950 text-xs flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-purple-700" />
                  Prescriptive Recommendations for Pharmacist
                </h4>
                <ul className="space-y-1.5 pl-2 text-slate-700">
                  {recommendations.map((rec, rIdx) => (
                    <li key={rIdx} className="flex items-start gap-1.5">
                      <span className="text-purple-600 font-bold">•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-navy-900 hover:bg-navy-950 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
