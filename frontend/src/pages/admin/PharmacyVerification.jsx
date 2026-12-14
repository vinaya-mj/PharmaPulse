import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck,
  Check,
  X,
  Building2,
  MapPin,
  Phone,
  FileBadge,
  RefreshCw,
  AlertCircle,
  FileText,
  Download,
  Eye,
  Calendar,
  Clock,
  Send,
  Ban,
  Search,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const PharmacyVerification = () => {
  const { t } = useTranslation();
  const [pharmacies, setPharmacies] = useState([]);
  const [filterStatus, setFilterStatus] = useState('pending_verification');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [docActionId, setDocActionId] = useState(null);
  const [toast, setToast] = useState(null);

  // Status Action Modal State
  const [actionModal, setActionModal] = useState({
    open: false,
    type: null, // 'reject' | 'additional_docs' | 'suspend'
    pharmacy: null,
    reason: '',
    error: '',
  });

  // Document Preview Modal State
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const fetchPharmacies = async () => {
    setLoading(true);
    try {
      const url = filterStatus ? `/admin/pharmacies?status=${filterStatus}` : '/admin/pharmacies';
      const res = await api.get(url);
      setPharmacies(res.data);
    } catch (err) {
      console.error('Failed to load pharmacies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacies();
  }, [filterStatus]);

  const handleStatusUpdate = async (pharmacyId, statusKey, reason = '', adminNotes = '') => {
    setActionLoading(pharmacyId);
    try {
      const trimmedReason = (reason || '').trim();
      const trimmedNotes = (adminNotes || trimmedReason).trim();

      await api.post(`/admin/pharmacies/${pharmacyId}/verify`, {
        status: statusKey,
        reason: trimmedReason || trimmedNotes || undefined,
        admin_notes: trimmedNotes || trimmedReason || undefined,
      });

      setToast({
        type: 'success',
        message: `Pharmacy status updated to "${statusKey.replace(/_/g, ' ').toUpperCase()}" successfully.`,
      });
      fetchPharmacies();
      setActionModal({ open: false, type: null, pharmacy: null, reason: '', error: '' });
    } catch (err) {
      const errMsg = err.response?.data?.detail || 'Status update failed';
      setToast({ type: 'error', message: errMsg });
    } finally {
      setActionLoading(null);
    }
  };

  const openActionModal = (pharmacy, type) => {
    setActionModal({
      open: true,
      type,
      pharmacy,
      reason: '',
      error: '',
    });
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    if (!actionModal.pharmacy) return;
    const trimmed = (actionModal.reason || '').trim();

    if (['additional_docs', 'reject'].includes(actionModal.type) && !trimmed) {
      setActionModal((prev) => ({
        ...prev,
        error: 'A specific explanation or regulatory directive is required for this action.',
      }));
      return;
    }

    if (actionModal.type === 'reject') {
      handleStatusUpdate(actionModal.pharmacy.id, 'rejected', trimmed, trimmed);
    } else if (actionModal.type === 'additional_docs') {
      handleStatusUpdate(actionModal.pharmacy.id, 'additional_docs_required', trimmed, trimmed);
    } else if (actionModal.type === 'suspend') {
      handleStatusUpdate(
        actionModal.pharmacy.id,
        'suspended',
        trimmed || 'Pharmacy operations suspended pending administrative compliance audit.',
        trimmed || 'Pharmacy operations suspended pending administrative compliance audit.'
      );
    }
  };

  const downloadLicenseDocument = async (pharmacyId, docName) => {
    setDocActionId(`dl-${pharmacyId}`);
    try {
      const response = await api.get(`/admin/pharmacies/${pharmacyId}/license-document?download=true`, {
        responseType: 'blob',
      });

      const blob = response.data;
      if (!blob || blob.size === 0 || blob.type === 'text/html' || blob.type === 'application/json') {
        throw new Error('Invalid document payload');
      }

      const disposition = response.headers?.['content-disposition'] || '';
      const match = disposition.match(/filename="?([^";]+)"?/i);
      const resolvedName = (match && match[1]) || docName || `license-doc-${pharmacyId}.pdf`;

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = resolvedName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      const detail = err?.response?.data instanceof Blob ? null : err?.response?.data?.detail;
      setToast({
        type: 'error',
        message: detail || 'Could not download licence document. Ask the pharmacy owner to re-upload their document.',
      });
    } finally {
      setDocActionId(null);
    }
  };

  const handlePreviewDocument = async (pharmacy) => {
    setDocActionId(`view-${pharmacy.id}`);
    try {
      const res = await api.get(`/admin/pharmacies/${pharmacy.id}/license-document`, {
        responseType: 'blob',
      });
      const blob = res.data;
      if (!blob || blob.size === 0 || blob.type === 'text/html' || blob.type === 'application/json') {
        throw new Error('Invalid document payload');
      }

      const blobUrl = URL.createObjectURL(blob);
      const filename = pharmacy.license_doc_name || `Licence-${pharmacy.drug_license_no}`;
      const ext = filename.split('.').pop()?.toLowerCase() || 'pdf';
      const isPdf = blob.type === 'application/pdf' || ext === 'pdf';
      const isImage = blob.type.startsWith('image/') || ['jpg', 'jpeg', 'png'].includes(ext);

      setPreviewDoc({
        pharmacy,
        url: blobUrl,
        filename,
        isPdf,
        isImage,
      });
    } catch (err) {
      setToast({
        type: 'error',
        message: 'Could not load document preview. The file is unavailable in persistent storage.',
      });
    } finally {
      setDocActionId(null);
    }
  };

  const closePreviewModal = () => {
    if (previewDoc?.url) {
      URL.revokeObjectURL(previewDoc.url);
    }
    setPreviewDoc(null);
  };

  const filteredPharmacies = pharmacies.filter((p) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      p.name?.toLowerCase().includes(query) ||
      p.drug_license_no?.toLowerCase().includes(query) ||
      p.city?.toLowerCase().includes(query) ||
      p.owner?.email?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold shadow-lg transition-all animate-fadeIn ${
            toast.type === 'success'
              ? 'bg-emerald-600 text-white'
              : 'bg-rose-600 text-white'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="p-1 hover:bg-white/20 rounded-lg cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
              Regulatory Compliance
            </span>
            <span className="text-xs text-slate-400 font-medium">Drug Control Administration</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Pharmacy Verification & Licensing
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Inspect Form 20/21 Retail Drug Licences, view official government certificates in live preview, and execute approvals, revisions, or suspensions.
          </p>
        </div>

        <button
          onClick={fetchPharmacies}
          disabled={loading}
          className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl transition-all self-start sm:self-auto flex items-center gap-2 text-xs font-bold shadow-2xs cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            {[
              { key: 'pending_verification', label: 'Pending Verification' },
              { key: 'under_review', label: 'Under Review' },
              { key: 'additional_docs_required', label: 'Docs Needed' },
              { key: 'approved', label: 'Approved / Active' },
              { key: 'rejected', label: 'Rejected' },
              { key: 'suspended', label: 'Suspended' },
              { key: '', label: 'All Applications' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilterStatus(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  filterStatus === tab.key
                    ? 'bg-navy-950 text-white shadow-md'
                    : 'text-slate-500 hover:text-navy-900 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter by name, DL No, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Pharmacy Cards List */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Retrieving pharmacy submissions...</p>
        </div>
      ) : filteredPharmacies.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-navy-900">No pharmacies found</p>
          <p className="text-xs text-slate-500">There are no applications matching your current filter.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPharmacies.map((p) => {
            const isApproved = p.status === 'approved' || p.status === 'verified';
            const isUnderReview = p.status === 'under_review';
            const isDocsNeeded = p.status === 'additional_docs_required';
            const isRejected = p.status === 'rejected';
            const isSuspended = p.status === 'suspended';

            const hasDoc = Boolean(p.has_license_doc || p.has_document);
            const docMissing = Boolean(p.doc_missing_from_storage);

            return (
              <div
                key={p.id}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs card-hover flex flex-col lg:flex-row lg:items-start justify-between gap-6"
              >
                <div className="space-y-4 flex-1">
                  {/* Top Bar with Name, Type & Status */}
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-black text-navy-900 text-lg">{p.name}</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                      {p.pharmacy_type || 'Retail Pharmacy'}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>

                  {/* License and Address Meta Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Drug Licence No</span>
                      <p className="font-mono font-bold text-navy-900 flex items-center gap-1.5">
                        <FileBadge className="w-3.5 h-3.5 text-emerald-600" />
                        {p.drug_license_no}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Pharmacy Reg No</span>
                      <p className="font-mono font-bold text-navy-900">
                        {p.pharmacy_reg_no || 'Pending Entry'}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Issuing Authority</span>
                      <p className="font-semibold text-navy-900 truncate">
                        {p.issuing_authority || 'State Drug Control'}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Licence Validity</span>
                      <p className="font-medium text-navy-900 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {p.license_valid_until || 'Not Specified'}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Location</span>
                      <p className="font-medium text-navy-900 flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {p.city}{p.district ? `, ${p.district}` : ''}{p.state ? `, ${p.state}` : ''} {p.pincode ? `- ${p.pincode}` : ''}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Owner Contact</span>
                      <p className="font-medium text-navy-900 truncate flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{p.owner?.phone || p.contact_phone || 'N/A'} • {p.owner?.email}</span>
                      </p>
                    </div>
                  </div>

                  {/* Document and Notes Section */}
                  <div className="space-y-2.5 text-xs">
                    {hasDoc ? (
                      <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 text-emerald-950 shadow-2xs space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                            PHARMACY LICENCE DOCUMENT
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[10px] font-bold uppercase text-emerald-700">
                            {(p.document_ext || p.license_doc_name?.split('.').pop() || 'PDF').replace('.', '').toUpperCase()}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="font-bold text-xs truncate max-w-xs" title={p.license_doc_name || 'Government-Licence'}>
                                {p.license_doc_name || 'Government-Licence-Document'}
                              </p>
                              <p className="text-[10px] text-emerald-700">
                                Uploaded:{' '}
                                {p.license_doc_uploaded_at
                                  ? new Date(p.license_doc_uploaded_at).toLocaleDateString()
                                  : p.created_at
                                  ? String(p.created_at).slice(0, 10)
                                  : 'Recorded'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={docActionId === `view-${p.id}`}
                              onClick={() => handlePreviewDocument(p)}
                              className="px-2.5 py-1.5 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all shadow-2xs cursor-pointer disabled:opacity-60"
                              title="Open in-app preview"
                            >
                              <Eye className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{docActionId === `view-${p.id}` ? 'Loading...' : 'Preview'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={docActionId === `dl-${p.id}`}
                              onClick={() => downloadLicenseDocument(p.id, p.license_doc_name)}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all shadow-2xs cursor-pointer disabled:opacity-60"
                              title="Download document"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{docActionId === `dl-${p.id}` ? 'Downloading...' : 'Download'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : docMissing ? (
                      <div className="flex items-center gap-1.5 p-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                        <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                        <span>Legacy file unavailable ({p.license_doc_name || 'Document'}) — ask pharmacy to re-upload via Status Tracker</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 p-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                        <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                        <span>No uploaded licence document on record</span>
                      </div>
                    )}

                    {p.last_resubmission_notes && (
                      <div className="text-[11px] text-emerald-900 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                        <strong>Owner Resubmission Remarks:</strong> {p.last_resubmission_notes}
                        {p.last_resubmitted_at && (
                          <span className="ml-2 text-emerald-700">
                            ({new Date(p.last_resubmitted_at).toLocaleString()})
                          </span>
                        )}
                      </div>
                    )}

                    {p.rejection_reason && (
                      <div className="text-[11px] text-rose-800 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 font-medium">
                        <strong>Directive / Reason:</strong> {p.rejection_reason}
                      </div>
                    )}

                    {p.admin_notes && p.admin_notes !== p.rejection_reason && (
                      <div className="text-[11px] text-slate-600 italic bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                        <strong>Admin Note:</strong> {p.admin_notes}
                      </div>
                    )}
                  </div>
                </div>

                {/* Verification Control Action Buttons */}
                <div className="flex flex-wrap lg:flex-col items-center gap-2 lg:min-w-[170px] justify-end">
                  {!isApproved && (
                    <button
                      onClick={() => handleStatusUpdate(p.id, 'approved', 'Documents verified and retail licence validated.')}
                      disabled={actionLoading === p.id}
                      className="w-full px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve Pharmacy</span>
                    </button>
                  )}

                  {!isUnderReview && !isApproved && (
                    <button
                      onClick={() => handleStatusUpdate(p.id, 'under_review', 'Verification underway. Verifying with state portal.')}
                      disabled={actionLoading === p.id}
                      className="w-full px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 border border-blue-200 cursor-pointer disabled:opacity-50"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Mark Under Review</span>
                    </button>
                  )}

                  <button
                    onClick={() => openActionModal(p, 'additional_docs')}
                    disabled={actionLoading === p.id}
                    className="w-full px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 border border-amber-200 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Request Docs</span>
                  </button>

                  {!isRejected && (
                    <button
                      onClick={() => openActionModal(p, 'reject')}
                      disabled={actionLoading === p.id}
                      className="w-full px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 border border-rose-200 cursor-pointer disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject Application</span>
                    </button>
                  )}

                  {isApproved && (
                    <button
                      onClick={() => openActionModal(p, 'suspend')}
                      disabled={actionLoading === p.id}
                      className="w-full px-4 py-2 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 border border-slate-200 cursor-pointer disabled:opacity-50"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Suspend Access</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Action / Reason Modal */}
      {actionModal.open && actionModal.pharmacy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Administrative Decision
              </span>
              <h3 className="text-lg font-black text-navy-900">
                {actionModal.type === 'reject' && 'Reject Pharmacy Application'}
                {actionModal.type === 'additional_docs' && 'Request Additional Documentation'}
                {actionModal.type === 'suspend' && 'Suspend Pharmacy Store Access'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Target Store: <strong className="text-navy-900">{actionModal.pharmacy.name}</strong> (DL: {actionModal.pharmacy.drug_license_no})
              </p>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-navy-900 uppercase tracking-wider mb-1.5 text-[11px]">
                  Reason / Regulatory Directive (Visible to Applicant) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={actionModal.reason}
                  onChange={(e) => setActionModal({ ...actionModal, reason: e.target.value, error: '' })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  placeholder={
                    actionModal.type === 'reject'
                      ? 'State the official reason for rejection (e.g. mismatch with state drug register, invalid license credentials)...'
                      : actionModal.type === 'additional_docs'
                      ? 'State exactly what documents are needed (e.g. updated Form 20/21, registered pharmacist certificate)...'
                      : 'Specify the compliance justification for store suspension...'
                  }
                />
                {actionModal.error && (
                  <p className="text-rose-600 text-xs mt-1.5 font-bold">{actionModal.error}</p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActionModal({ open: false, type: null, pharmacy: null, reason: '', error: '' })}
                  className="px-4 py-2 text-slate-600 hover:text-navy-900 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === actionModal.pharmacy.id}
                  className={`px-5 py-2.5 text-white font-bold rounded-xl shadow-md transition-all cursor-pointer ${
                    actionModal.type === 'reject'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : actionModal.type === 'suspend'
                      ? 'bg-navy-950 hover:bg-black'
                      : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  Confirm Action
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Live Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-navy-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-4xl w-full flex flex-col max-h-[92vh] shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Top Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-3 truncate">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-xs">
                  <FileBadge className="w-5 h-5" />
                </div>
                <div className="truncate">
                  <h3 className="font-extrabold text-navy-900 text-sm sm:text-base truncate">
                    {previewDoc.pharmacy.name} — Licence Document
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    DL No: {previewDoc.pharmacy.drug_license_no} • {previewDoc.filename}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadLicenseDocument(previewDoc.pharmacy.id, previewDoc.filename)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </button>
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs transition-colors cursor-pointer"
                  title="Open in new window"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={closePreviewModal}
                  className="p-2 bg-slate-200 hover:bg-rose-100 hover:text-rose-700 text-slate-700 rounded-xl transition-colors cursor-pointer"
                  title="Close Preview (Esc)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Document Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-100/60 flex items-center justify-center">
              {previewDoc.isPdf ? (
                <iframe
                  src={previewDoc.url}
                  title="Licence Document PDF Preview"
                  className="w-full h-[65vh] rounded-2xl border border-slate-300 bg-white shadow-inner"
                />
              ) : previewDoc.isImage ? (
                <div className="p-2 bg-white rounded-2xl shadow-md border border-slate-200 max-h-[70vh] flex items-center justify-center overflow-auto">
                  <img
                    src={previewDoc.url}
                    alt="Licence Document"
                    className="max-h-[65vh] w-auto object-contain rounded-xl"
                  />
                </div>
              ) : (
                <div className="text-center p-8 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-3">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto" />
                  <p className="font-bold text-navy-900 text-sm">Preview not directly supported for this format</p>
                  <p className="text-xs text-slate-500 font-mono">{previewDoc.filename}</p>
                  <button
                    onClick={() => downloadLicenseDocument(previewDoc.pharmacy.id, previewDoc.filename)}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
                  >
                    Download to View
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
