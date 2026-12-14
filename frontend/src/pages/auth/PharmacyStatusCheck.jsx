import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  Building2,
  FileBadge,
  Clock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  FileText,
  Mail,
  RefreshCw,
  Sparkles,
  HelpCircle,
  UploadCloud,
  Download,
  Eye,
  Check,
  X,
  Send
} from 'lucide-react';
import api from '../../api/client';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { StatusBadge } from '../../components/StatusBadge';

const normalizeHistory = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && typeof parsed === 'object') return [parsed];
    } catch {
      return [];
    }
    return [];
  }
  if (typeof raw === 'object') return [raw];
  return [];
};

export const PharmacyStatusCheck = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('query') || searchParams.get('email') || '';

  const [query, setQuery] = useState(initialQuery);
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Resubmission State
  const [resubmitFile, setResubmitFile] = useState(null);
  const [resubmitNotes, setResubmitNotes] = useState('');
  const [resubmitLoading, setResubmitLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [resubmitError, setResubmitError] = useState('');
  const [resubmitSuccess, setResubmitSuccess] = useState('');

  const fetchStatus = async (searchVal = query) => {
    if (!searchVal.trim()) return;
    setLoading(true);
    setError('');
    setStatusData(null);
    setResubmitSuccess('');
    setResubmitError('');

    try {
      const res = await api.get(`/auth/pharmacy-status?query=${encodeURIComponent(searchVal.trim())}`);
      const payload = res.data || {};
      setStatusData({
        ...payload,
        history: normalizeHistory(payload.history),
      });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'No pharmacy application found matching this Drug Licence Number, Email, or Contact Phone.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      fetchStatus(initialQuery);
    }
  }, [initialQuery]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setResubmitError('');
    setResubmitSuccess('');
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const allowedExts = ['pdf', 'jpg', 'jpeg', 'png'];
    if (!allowedTypes.includes(file.type) && !allowedExts.includes(ext)) {
      setResubmitError('Unsupported document format. Please select a PDF, JPG, or PNG file.');
      setResubmitFile(null);
      return;
    }

    if (file.size === 0) {
      setResubmitError('The selected document file is empty.');
      setResubmitFile(null);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setResubmitError('File exceeds the 10 MB limit. Please upload a compressed PDF or image.');
      setResubmitFile(null);
      return;
    }

    setResubmitFile(file);
  };

  const handleResubmit = async (e) => {
    e.preventDefault();
    if (resubmitLoading || !statusData?.pharmacy_id) return;
    if (!resubmitFile) {
      setResubmitError('Please select a valid PDF, JPG, or PNG document to upload.');
      return;
    }

    setResubmitLoading(true);
    setUploadProgress(0);
    setResubmitError('');
    setResubmitSuccess('');

    try {
      const formData = new FormData();
      formData.append('license_document', resubmitFile);
      if (resubmitNotes.trim()) {
        formData.append('notes', resubmitNotes.trim());
      }

      const res = await api.post(
        `/auth/pharmacies/${statusData.pharmacy_id}/resubmit-document`,
        formData,
        {
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const pct = Math.min(99, Math.round((progressEvent.loaded * 100) / progressEvent.total));
              setUploadProgress(pct);
            }
          },
        }
      );

      setUploadProgress(100);
      setResubmitSuccess(res.data?.message || 'Document submitted successfully for administrator review.');
      setResubmitFile(null);
      setResubmitNotes('');
      await fetchStatus(query || statusData.drug_license_no);
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail;
      if (!err.response) {
        setResubmitError('Unable to connect to the server. Please check your internet connection and try again.');
      } else if (status === 401) {
        setResubmitError('Authentication expired. Please refresh or sign in again.');
      } else if (status === 413) {
        setResubmitError('File exceeds the 10 MB limit.');
      } else if (status >= 500) {
        setResubmitError(typeof detail === 'string' ? detail : 'Document storage failed on the server. Please try again.');
      } else {
        setResubmitError(typeof detail === 'string' ? detail : 'Document submission failed. Please verify the file and try again.');
      }
    } finally {
      setResubmitLoading(false);
    }
  };

  const getStatusExplanation = (status) => {
    switch (status) {
      case 'approved':
      case 'verified':
        return {
          title: 'Licence Approved & Verified',
          desc: 'Your statutory government drug licence has been reviewed and verified by the State Drugs Control Administration. Your Pharmacy Owner Dashboard and stock management access are fully unlocked.',
          alertClass: 'bg-emerald-50 text-emerald-950 border-emerald-200',
          nextStep: 'You can now sign in with your registered email and password to start managing medicine batches, sales, and predictive shortage forecasts.',
          actionButton: (
            <Link
              to="/login?panel=pharmacy"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md"
            >
              <span>Sign In to Pharmacy Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ),
        };
      case 'under_review':
        return {
          title: 'Documents Under Active Regulatory Review',
          desc: 'Your application and uploaded statutory licence documents are currently being inspected by the designated state drug regulatory administrator.',
          alertClass: 'bg-blue-50 text-blue-950 border-blue-200',
          nextStep: 'Regulatory reviews are typically processed within 24 to 48 hours. Please check back shortly.',
        };
      case 'additional_docs_required':
        return {
          title: 'Action Required: Additional Documents Requested',
          desc: 'The regulatory administrator has reviewed your application and requested supplementary or updated documentation before approval can be granted.',
          alertClass: 'bg-amber-50 text-amber-950 border-amber-300',
          nextStep: 'Please review the administrator remarks below and upload the requested document using the form below.',
        };
      case 'rejected':
        return {
          title: 'Licence Verification Rejected',
          desc: 'Your registration application could not be verified by the drug control administration.',
          alertClass: 'bg-rose-50 text-rose-950 border-rose-200',
          nextStep: 'Please review the official administrative remarks below. You may upload a revised licence document below or contact compliance@pharmapulse.in',
        };
      case 'suspended':
        return {
          title: 'Pharmacy Account Suspended',
          desc: 'This pharmacy account has been temporarily suspended by regulatory administrators.',
          alertClass: 'bg-rose-50 text-rose-950 border-rose-200',
          nextStep: 'Please contact your state drug control administration for compliance rectification.',
        };
      default:
        return {
          title: 'Application Queued for Verification',
          desc: 'Your registration details and government drug licence documents have been securely recorded and queued for state drug control review.',
          alertClass: 'bg-amber-50 text-amber-950 border-amber-200',
          nextStep: 'State drug regulatory administrators review applications in sequence. Once approved, your login access will unlock automatically.',
        };
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#202938] flex flex-col justify-between pb-10 font-sans">
      {/* Top Bar */}
      <header className="bg-white border-b border-[#E5EAF0] px-4 sm:px-8 h-16 flex items-center justify-between">
        <Logo size="md" showText={true} textClass="text-[#172B4D]" pulseColor="text-[#087F8C]" isNavbarLogo={true} />
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-[13px] text-[#697586] hover:text-[#172B4D] font-semibold">
            ← Back to Sign In
          </Link>
          <LanguageSelector />
        </div>
      </header>

      <div className="max-w-3xl w-full mx-auto my-8 px-4 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#DDF5EE] text-[#066671] border border-[#B5E8DD] rounded-full text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#087F8C]" />
            Live Application Status &amp; Document Portal
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#172B4D] tracking-tight">
            Pharmacy Verification &amp; Document Tracker
          </h1>
          <p className="text-[13px] sm:text-[14px] text-[#697586]">
            Enter your Drug Licence Number (DL No), registered Email address, or Phone Number to inspect your regulatory audit progress and submit requested documents.
          </p>
        </div>

        {/* Search Input Box */}
        <div className="bg-white rounded-3xl p-6 shadow-2xl border border-slate-100">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchStatus();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Drug Licence No. (e.g. KA-BLR-2026-X) or Email..."
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Check Status</span>
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="mt-4 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-2xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Status Result Card */}
        {statusData && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in duration-200">
            {/* Header with Name & Status Badge */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-black text-navy-900">{statusData.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  City: <strong>{statusData.city}</strong> • DL No:{' '}
                  <span className="font-mono font-bold text-emerald-700">{statusData.drug_license_no}</span>
                </p>
              </div>
              <StatusBadge status={statusData.status} size="lg" />
            </div>

            {/* Explanation Card */}
            {(() => {
              const exp = getStatusExplanation(statusData.status);
              return (
                <div className={`p-5 rounded-2xl border space-y-3 ${exp.alertClass}`}>
                  <h4 className="font-extrabold text-sm flex items-center gap-2">
                    <span>{exp.title}</span>
                  </h4>
                  <p className="text-xs leading-relaxed opacity-90">{exp.desc}</p>

                  {/* Admin remarks / Directive if any */}
                  {statusData.rejection_reason && (
                    <div className="p-3.5 bg-white/90 rounded-xl border border-rose-300 text-xs text-rose-950 space-y-1 shadow-2xs">
                      <p className="font-extrabold text-[11px] uppercase tracking-wider text-rose-700">
                        Official Administrator Directive / Reason:
                      </p>
                      <p className="font-bold text-sm text-navy-900">{statusData.rejection_reason}</p>
                    </div>
                  )}

                  {statusData.admin_notes && statusData.admin_notes !== statusData.rejection_reason && (
                    <div className="p-3.5 bg-white/90 rounded-xl border border-amber-300 text-xs text-amber-950 space-y-1 shadow-2xs">
                      <p className="font-extrabold text-[11px] uppercase tracking-wider text-amber-800">
                        Admin Note:
                      </p>
                      <p className="font-medium">{statusData.admin_notes}</p>
                    </div>
                  )}

                  <div className="pt-2 border-t border-current/15 text-xs">
                    <p className="font-bold">Next Steps:</p>
                    <p className="opacity-90 mt-0.5">{exp.nextStep}</p>
                  </div>

                  {exp.actionButton && <div className="pt-2">{exp.actionButton}</div>}
                </div>
              );
            })()}

            {/* Document Resubmission Form (When Additional Docs Required, Rejected, or Legacy Doc Missing) */}
            {(statusData.doc_missing_from_storage ||
              ['additional_docs_required', 'rejected', 'pending_verification', 'under_review'].includes(
                statusData.status
              )) && (
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center gap-2">
                  <UploadCloud className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-black text-navy-900 text-sm">
                    {statusData.status === 'additional_docs_required'
                      ? 'Submit Requested Supporting Documents'
                      : 'Upload Revised / Replacement Licence Document'}
                  </h4>
                </div>
                <p className="text-xs text-slate-500">
                  Upload a clear scanned copy of your Form 20/21, registered pharmacist certificate, or renewal endorsement (PDF, JPG, PNG up to 10MB).
                </p>

                {(statusData.admin_notes || statusData.rejection_reason) && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
                    <span className="font-bold block">Administrator Request / Reason:</span>
                    <span className="mt-0.5 block">{statusData.admin_notes || statusData.rejection_reason}</span>
                  </div>
                )}

                {resubmitSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{resubmitSuccess}</span>
                  </div>
                )}

                {resubmitError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>{resubmitError}</span>
                  </div>
                )}

                <form onSubmit={handleResubmit} className="space-y-3">
                  <div>
                    <label className="block text-navy-900 font-bold text-xs mb-1">
                      Select Document File *
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleFileChange}
                      className="w-full text-xs text-slate-600 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                    />
                    {resubmitFile && (
                      <div className="mt-2 px-3 py-2 bg-white border border-emerald-200 rounded-xl flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-bold text-navy-900 truncate">{resubmitFile.name}</span>
                        </div>
                        <span className="text-[11px] text-slate-500 shrink-0">
                          {(resubmitFile.size / (1024 * 1024)).toFixed(2)} MB
                        </span>
                      </div>
                    )}
                    {resubmitLoading && uploadProgress > 0 && (
                      <div className="mt-2 space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold text-emerald-700">
                          <span>Uploading document...</span>
                          <span>{uploadProgress}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 transition-all duration-200"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-navy-900 font-bold text-xs mb-1">
                      Applicant Remarks / Comments (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={resubmitNotes}
                      onChange={(e) => setResubmitNotes(e.target.value)}
                      placeholder="Add any clarifying notes or certificate numbers..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={resubmitLoading || !resubmitFile}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {resubmitLoading ? (
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit Documents for Audit</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* Application Parameters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Licence Document</span>
                {statusData.has_document ? (
                  <div className="mt-1 flex items-center gap-1.5 font-bold text-emerald-700">
                    <FileText className="w-3.5 h-3.5" />
                    <span className="truncate">{statusData.license_doc_name || 'Uploaded'}</span>
                  </div>
                ) : statusData.doc_missing_from_storage ? (
                  <span className="font-extrabold text-amber-700 mt-1 block">Re-upload Required</span>
                ) : (
                  <span className="font-extrabold text-amber-700 mt-1 block">Not Uploaded</span>
                )}
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Licence Validity</span>
                <span className="font-extrabold text-navy-900 mt-1 block">
                  {statusData.license_valid_until || 'Registered'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Submission Date</span>
                <span className="font-extrabold text-navy-900 mt-1 block">
                  {statusData.submitted_at ? new Date(statusData.submitted_at).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Audited On</span>
                <span className="font-extrabold text-navy-900 mt-1 block">
                  {statusData.verified_at ? new Date(statusData.verified_at).toLocaleDateString() : 'In Progress'}
                </span>
              </div>
            </div>

            {/* Audit History Timeline */}
            {(() => {
              const historyList = normalizeHistory(statusData.history);
              if (historyList.length === 0) return null;
              return (
                <div className="pt-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Verification Audit Log
                  </h4>
                  <div className="space-y-2">
                    {historyList.map((h, i) => {
                      const item = h && typeof h === 'object' ? h : { status: String(h || '') };
                      const rawStatus = item.to_status || item.status || item.action || 'updated';
                      return (
                        <div
                          key={i}
                          className="p-3 bg-slate-50 rounded-xl text-xs flex items-center justify-between border border-slate-100"
                        >
                          <div>
                            <span className="font-extrabold text-navy-900 capitalize">
                              {String(rawStatus).replace(/_/g, ' ')}
                            </span>
                            {(item.reason || item.notes) && (
                              <p className="text-slate-600 mt-0.5 text-[11px] font-medium">
                                {item.reason || item.notes}
                              </p>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {item.timestamp ? new Date(item.timestamp).toLocaleString() : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      <div className="text-center text-xs text-slate-400 py-2">
        <p>© 2026 PharmaPulse. All rights reserved.</p>
      </div>
    </div>
  );
};
