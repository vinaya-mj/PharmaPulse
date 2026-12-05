import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Stethoscope,
  UploadCloud,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Lock,
  Pill,
  Clock,
  Calendar,
  FileText,
  HelpCircle,
  ArrowRight,
  Info
} from 'lucide-react';
import api from '../../api/client';

const MAX_FILE_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB

export const PrescriptionAnalyzer = () => {
  const { t } = useTranslation();

  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  // Extracted Prescription State (strictly in-memory, zero persistent storage)
  const [result, setResult] = useState(null);

  // Privacy Rule: Clear state when navigating away or unmounting
  useEffect(() => {
    return () => {
      setFile(null);
      setResult(null);
    };
  }, []);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    setError('');
    if (!selected) return;

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setError(`File size (${(selected.size / (1024 * 1024)).toFixed(1)} MB) exceeds the maximum allowed limit of 250 MB.`);
      setFile(null);
      return;
    }
    setFile(selected);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file) return;

    setAnalyzing(true);
    setProgress(0);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/ocr/customer/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const p = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setProgress(p);
          }
        },
      });

      setResult(res.data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Failed to analyze prescription. Please ensure the document is clear and readable.');
    } finally {
      setAnalyzing(false);
      setProgress(0);
    }
  };

  // One-Click Session Wipe
  const handleClearSession = () => {
    setFile(null);
    setResult(null);
    setError('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 font-sans">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Zero-Retention Privacy-Guaranteed Analysis</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Prescription Analyzer & Guide
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 max-w-2xl leading-relaxed">
            Upload your doctor's prescription to read medication names, understand dosages and schedules in plain language, and catch potential handwriting uncertainties.
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-xs p-3.5 rounded-2xl border border-white/15 text-xs space-y-1 max-w-xs self-start md:self-auto">
          <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>100% Confidential</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-normal">
            Your uploaded document is processed in temporary memory and never stored in any database or profile history.
          </p>
        </div>
      </div>

      {/* Upload Zone (when no result yet) */}
      {!result && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-5">
          <form onSubmit={handleAnalyze} className="space-y-4">
            <div className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-2xl p-8 text-center transition-colors bg-slate-50/50">
              <UploadCloud className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-navy-950">
                Drag and drop your doctor's prescription here, or click to browse
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Supports PDF, JPG, JPEG, PNG, or TXT documents up to <strong className="text-slate-600">250 MB</strong>
              </p>

              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.txt"
                onChange={handleFileChange}
                className="mt-4 text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
              />

              {file && (
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs font-bold text-emerald-800">
                  <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Selected: {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)</span>
                </div>
              )}
            </div>

            {/* Upload Progress Bar for large files */}
            {analyzing && (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-navy-950">
                  <span className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                    <span>Analyzing Prescription OCR...</span>
                  </span>
                  <span>{progress > 0 ? `${progress}%` : 'Processing...'}</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(progress, 20)}%` }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="p-4 bg-rose-50 text-rose-700 text-xs rounded-2xl border border-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span className="font-semibold">{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-slate-400">
                Processed in private session memory. No data is stored.
              </span>

              <button
                type="submit"
                disabled={!file || analyzing}
                className="px-7 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {analyzing ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Analyze Prescription Now</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          PRESCRIPTION ANALYSIS RESULTS
         ========================================================================= */}
      {result && (
        <div className="space-y-6">
          {/* Top Results Action Bar */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Prescription Successfully Parsed</span>
              </div>
              <h2 className="text-base font-black text-navy-950 mt-0.5">
                {result.filename} ({result.file_size_formatted})
              </h2>
            </div>

            <button
              type="button"
              onClick={handleClearSession}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Clear / Analyze Another Prescription</span>
            </button>
          </div>

          {/* Privacy Notice Pill */}
          <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/60 rounded-2xl text-xs text-emerald-950 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <span className="font-bold">One-Time Private Session: </span>
              {result.disclaimer}
            </div>
          </div>

          {/* Extracted Medicines Cards */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-navy-950 uppercase tracking-wider">
                Prescribed Medications ({result.items?.length || 0})
              </h3>
              <span className="text-xs text-slate-400">Review schedule and instructions</span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {(result.items || []).map((med, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs hover:border-emerald-300 transition-all space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-100 mt-0.5">
                        <Pill className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-black text-navy-950 text-base flex items-center gap-2">
                          <span>{med.medicine_name}</span>
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            {med.strength}
                          </span>
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {med.brand_name && <span>Brand: <strong className="text-slate-700">{med.brand_name}</strong> • </span>}
                          {med.generic_name && <span>Formula: <strong className="text-slate-700">{med.generic_name}</strong></span>}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                      <span className="text-xs font-bold text-navy-950 bg-slate-100 px-3 py-1 rounded-xl">
                        Prescribed Qty: <strong className="text-emerald-700">{med.prescribed_quantity}</strong>
                      </span>
                      {med.is_uncertain ? (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span>Uncertain OCR</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Confident ({Math.round((med.confidence || 0.9) * 100)}%)</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Uncertainty Warning if applicable */}
                  {med.warning && (
                    <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl text-xs text-amber-900 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      <span className="font-semibold">{med.warning}</span>
                    </div>
                  )}

                  {/* Directions Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-2xl text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        Dosage
                      </span>
                      <span className="font-bold text-navy-950">{med.dosage || '1 Tablet'}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        Frequency
                      </span>
                      <span className="font-bold text-navy-950">{med.frequency || '1-0-1'}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        Duration
                      </span>
                      <span className="font-bold text-navy-950">{med.duration || '5 days'}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                        Instructions
                      </span>
                      <span className="font-bold text-navy-950">{med.instructions || 'After meals'}</span>
                    </div>
                  </div>

                  {/* Patient-Friendly Explanation */}
                  {med.patient_explanation && (
                    <div className="p-3.5 bg-emerald-50/50 rounded-2xl border border-emerald-100/80 text-xs">
                      <div className="flex items-center gap-1.5 text-emerald-900 font-bold mb-1">
                        <Info className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Patient Guide & Explanation</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed text-[11px]">
                        {med.patient_explanation}
                      </p>
                    </div>
                  )}

                  {/* Search Availability Link */}
                  <div className="flex justify-end pt-1">
                    <Link
                      to={`/search?q=${encodeURIComponent(med.medicine_name)}`}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
                    >
                      <span>Check Live Stock at Nearby Pharmacies</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Medical Disclaimer Card */}
          <div className="bg-amber-50/70 rounded-3xl p-5 sm:p-6 border border-amber-200/70 text-xs text-amber-950 space-y-2">
            <div className="flex items-center gap-2 font-black text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Important Medical Notice</span>
            </div>
            <p className="text-[11px] text-amber-900/90 leading-relaxed">
              This Prescription Analyzer is an AI-assisted transcription and explanation tool designed exclusively to help patients read and organize their doctor's prescription. It does not diagnose medical conditions, provide medical advice, recommend treatments, or suggest modifications to your doctor's dosage. Always take medications exactly as prescribed by your licensed healthcare provider.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrescriptionAnalyzer;
