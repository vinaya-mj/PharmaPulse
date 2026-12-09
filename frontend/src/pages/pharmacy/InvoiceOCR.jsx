import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Edit,
  Check,
  Trash2,
  Clock,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Sparkles,
  Stethoscope,
  Eye,
  AlertTriangle,
  Package,
  Layers,
  ChevronRight,
  X,
  FileCheck,
  Download
} from 'lucide-react';
import api from '../../api/client';

const MAX_FILE_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB

export const InvoiceOCR = () => {
  const { t } = useTranslation();

  // Mode: 'prescription' (primary) | 'invoice' (batch ingestion)
  const [activeTab, setActiveTab] = useState('prescription');

  // File & Upload state
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Prescription Analysis State
  const [prescriptionData, setPrescriptionData] = useState(null);
  const [prescriptionItems, setPrescriptionItems] = useState([]);
  const [documentsHistory, setDocumentsHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Invoice Ingestion State
  const [invoiceData, setInvoiceData] = useState(null);
  const [invoiceItems, setInvoiceItems] = useState([]);
  const [invoiceHistory, setInvoiceHistory] = useState([]);
  const [importingInvoice, setImportingInvoice] = useState(false);

  // Delete Confirmation Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // View Document Modal
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewingDocument, setViewingDocument] = useState(null);

  // Fetch prescription document history every time section is opened
  const fetchPrescriptionDocuments = async () => {
    setLoadingHistory(true);
    try {
      const res = await api.get('/ocr/pharmacy/documents');
      setDocumentsHistory(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.warn('Failed to load prescription document history:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Fetch distributor invoice history
  const fetchInvoiceHistory = async () => {
    try {
      const res = await api.get('/ocr/history');
      setInvoiceHistory(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.warn('Failed to load invoice history:', err);
    }
  };

  useEffect(() => {
    fetchPrescriptionDocuments();
    fetchInvoiceHistory();
  }, []);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    setError('');
    setSuccessMsg('');
    if (!selected) return;

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setError(`Selected file size (${(selected.size / (1024 * 1024)).toFixed(1)} MB) exceeds the maximum allowed limit of 250 MB.`);
      setFile(null);
      return;
    }
    setFile(selected);
  };

  // Handle Prescription OCR Analysis
  const handleAnalyzePrescription = async (e) => {
    e.preventDefault();
    if (!file) return;

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('File size exceeds the 250 MB limit.');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError('');
    setSuccessMsg('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/ocr/pharmacy/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percent);
          }
        },
      });

      setPrescriptionData(res.data);
      setPrescriptionItems(res.data.items || []);
      setSuccessMsg('Prescription analyzed successfully and cross-referenced with your live inventory.');
      fetchPrescriptionDocuments();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Failed to process prescription OCR. Please verify the document format.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  // Handle Invoice Upload (Batch Ingestion)
  const handleUploadInvoice = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);
    setError('');
    setSuccessMsg('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/ocr/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        },
      });
      setInvoiceData(res.data);
      setInvoiceItems(res.data.items || []);
      setSuccessMsg('Purchase invoice scanned. Please review items below before confirming into inventory.');
      fetchInvoiceHistory();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to process invoice OCR.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  // Edit prescription item row
  const handlePrescriptionItemChange = (idx, field, value) => {
    const updated = [...prescriptionItems];
    updated[idx][field] = value;

    // Recalculate shortage if prescribed_quantity or stock_available changed
    if (field === 'prescribed_quantity' || field === 'stock_available') {
      const pQty = parseInt(updated[idx].prescribed_quantity || 0, 10);
      const sQty = parseInt(updated[idx].stock_available || 0, 10);
      if (sQty === 0) {
        updated[idx].status = 'Out of stock';
        updated[idx].shortage_quantity = pQty;
      } else if (sQty < pQty) {
        updated[idx].status = 'Partially available';
        updated[idx].shortage_quantity = pQty - sQty;
      } else {
        updated[idx].status = 'Available in stock';
        updated[idx].shortage_quantity = 0;
      }
    }

    setPrescriptionItems(updated);
  };

  // Confirm Invoice Import into Inventory
  const handleConfirmInvoiceImport = async () => {
    if (!invoiceData?.invoice_id) return;
    setImportingInvoice(true);
    setError('');
    try {
      await api.post(`/ocr/${invoiceData.invoice_id}/confirm`, { items: invoiceItems });
      setSuccessMsg('Invoice verified and batches successfully imported into your FEFO inventory!');
      setInvoiceData(null);
      setInvoiceItems([]);
      setFile(null);
      fetchInvoiceHistory();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to import batches into inventory.');
    } finally {
      setImportingInvoice(false);
    }
  };

  // Open Document in View Modal or New Tab
  const handleOpenDocument = async (doc) => {
    try {
      const res = await api.get(`/ocr/pharmacy/documents/${doc.id}`);
      setViewingDocument(res.data);
      setViewModalOpen(true);
    } catch (err) {
      alert('Could not retrieve document details: ' + (err.response?.data?.detail || err.message));
    }
  };

  // Trigger Delete Modal
  const confirmDeleteDocument = (doc) => {
    setDocumentToDelete(doc);
    setDeleteModalOpen(true);
  };

  // Execute Deletion
  const handleDeleteDocument = async () => {
    if (!documentToDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/ocr/pharmacy/documents/${documentToDelete.id}`);
      setDeleteModalOpen(false);
      setDocumentToDelete(null);
      // Immediately refresh the list
      fetchPrescriptionDocuments();
      if (prescriptionData?.document_id === documentToDelete.id) {
        setPrescriptionData(null);
        setPrescriptionItems([]);
      }
    } catch (err) {
      alert('Failed to delete document: ' + (err.response?.data?.detail || err.message));
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status) => {
    const s = String(status).toLowerCase();
    if (s.includes('available in stock') || s === 'in stock') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
          <span>Available in stock</span>
        </span>
      );
    }
    if (s.includes('partially')) {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
          <AlertTriangle className="w-3 h-3 text-amber-600" />
          <span>Partially available</span>
        </span>
      );
    }
    if (s.includes('out of stock')) {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
          <AlertCircle className="w-3 h-3 text-rose-600" />
          <span>Out of stock</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
        <Package className="w-3 h-3 text-slate-400" />
        <span>Not matched in catalogue</span>
      </span>
    );
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header Banner */}
      <div className="bg-white border border-[#E5EAF0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,43,77,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#DDF5EE] text-[#066671] border border-[#B5E8DD] rounded-full text-[12px] font-semibold mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-[#087F8C]" />
            <span>High-Capacity Prescription &amp; Ingestion OCR (Up to 250 MB)</span>
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[#172B4D]">
            Pharmacy OCR &amp; Prescription Analysis
          </h1>
          <p className="text-[#697586] text-[13px] sm:text-[14px] mt-1 max-w-2xl leading-relaxed">
            Upload doctor prescriptions to analyze prescribed medications, automatically cross-check against your pharmacy's live stock, detect shortages, and inspect supplier invoices.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={fetchPrescriptionDocuments}
            className="px-3.5 h-10 bg-[#F7F9FC] hover:bg-[#EDF9F8] text-[#172B4D] text-[13px] font-semibold rounded-lg border border-[#E5EAF0] transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Refresh Document History"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#087F8C] ${loadingHistory ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="bg-slate-100 p-1.5 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-1.5 border border-slate-200/80">
        <button
          type="button"
          onClick={() => {
            setActiveTab('prescription');
            setError('');
            setSuccessMsg('');
          }}
          className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'prescription'
              ? 'bg-white text-navy-950 shadow-xs border border-slate-200/60'
              : 'text-slate-600 hover:text-navy-950'
          }`}
        >
          <Stethoscope className={`w-4 h-4 ${activeTab === 'prescription' ? 'text-emerald-600' : 'text-slate-400'}`} />
          <span>Doctor Prescription OCR & Stock Match</span>
          <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
            Stock Check
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('invoice');
            setError('');
            setSuccessMsg('');
          }}
          className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'invoice'
              ? 'bg-white text-navy-950 shadow-xs border border-slate-200/60'
              : 'text-slate-600 hover:text-navy-950'
          }`}
        >
          <FileText className={`w-4 h-4 ${activeTab === 'invoice' ? 'text-blue-600' : 'text-slate-400'}`} />
          <span>Distributor Invoice Scanner</span>
          <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full border border-blue-200">
            Batch Ingestion
          </span>
        </button>
      </div>

      {/* Upload Zone */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
        <form onSubmit={activeTab === 'prescription' ? handleAnalyzePrescription : handleUploadInvoice} className="space-y-4">
          <div className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-2xl p-6 sm:p-8 text-center transition-colors bg-slate-50/50">
            <UploadCloud className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-navy-900">
              {activeTab === 'prescription'
                ? "Drag & drop doctor's prescription (PDF or Image) or click to browse"
                : 'Drag & drop distributor purchase bill / challan or click to browse'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Supports PDF, JPG, JPEG, PNG, or TXT documents up to <strong className="text-slate-600">250 MB per file</strong>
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
          {uploading && (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-navy-950">
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                  <span>Processing OCR & Analyzing Document...</span>
                </span>
                <span>{uploadProgress > 0 ? `${uploadProgress}%` : 'Reading file contents...'}</span>
              </div>
              <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(uploadProgress, 15)}%` }}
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

          {successMsg && (
            <div className="p-4 bg-emerald-50 text-emerald-800 text-xs rounded-2xl border border-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span className="font-semibold">{successMsg}</span>
            </div>
          )}

          <div className="flex justify-between items-center pt-1">
            <span className="text-[11px] text-slate-400">
              {activeTab === 'prescription'
                ? 'Prescription analysis checks inventory without changing batches or stock.'
                : 'Invoice scanning allows batch importation after confirmation.'}
            </span>

            <button
              type="submit"
              disabled={!file || uploading}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {uploading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{activeTab === 'prescription' ? 'Analyze Prescription & Match Stock' : 'Scan Invoice'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* =========================================================================
          PRESCRIPTION OCR RESULTS TABLE (Required Table Layout)
         ========================================================================= */}
      {activeTab === 'prescription' && prescriptionItems.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                  <Stethoscope className="w-4 h-4" />
                </span>
                <h3 className="text-base font-black text-navy-950">
                  Prescription Extraction & Stock Availability
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Review prescribed medicines, strength, required quantities, and current inventory stock status.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-xl">
                {prescriptionItems.length} Prescribed Medications Found
              </span>
            </div>
          </div>

          {/* Safety Notice Banner */}
          <div className="p-3.5 bg-blue-50/70 border border-blue-200/60 rounded-2xl text-xs text-blue-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-[11px] leading-relaxed">
              <p className="font-bold">Clinical Safety Protocol</p>
              <p className="text-blue-800">
                Prescription analysis operates in <strong>read-only verification mode</strong>. It does not automatically create batches or modify active stock quantities. If handwriting is unclear, review and edit values in the fields below.
              </p>
            </div>
          </div>

          {/* Clean Results Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Medicine</th>
                  <th className="py-3 px-3">Strength</th>
                  <th className="py-3 px-3 text-center">Prescribed Quantity</th>
                  <th className="py-3 px-3 text-center">Stock Available</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Directions & Frequency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prescriptionItems.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                    {/* Medicine */}
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        <input
                          type="text"
                          value={item.medicine_name || ''}
                          onChange={(e) => handlePrescriptionItemChange(idx, 'medicine_name', e.target.value)}
                          className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-navy-950 focus:ring-1 focus:ring-emerald-500"
                        />
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                          {item.brand_name && <span className="font-semibold text-slate-600">{item.brand_name}</span>}
                          {item.generic_name && item.generic_name !== item.medicine_name && (
                            <span>• INN: {item.generic_name}</span>
                          )}
                          {item.is_uncertain && (
                            <span className="text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded font-bold border border-amber-200">
                              Uncertain OCR - Verify
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Strength */}
                    <td className="py-3 px-3 w-28">
                      <input
                        type="text"
                        value={item.strength || ''}
                        onChange={(e) => handlePrescriptionItemChange(idx, 'strength', e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-emerald-500"
                      />
                    </td>

                    {/* Prescribed Quantity */}
                    <td className="py-3 px-3 w-28 text-center">
                      <div className="space-y-0.5">
                        <input
                          type="number"
                          min="1"
                          value={item.prescribed_quantity || 1}
                          onChange={(e) => handlePrescriptionItemChange(idx, 'prescribed_quantity', e.target.value)}
                          className="w-20 mx-auto px-2 py-1 text-center bg-white border border-slate-200 rounded-lg text-xs font-black text-navy-950 focus:ring-1 focus:ring-emerald-500"
                        />
                        <span className="text-[10px] text-slate-400 block">units</span>
                      </div>
                    </td>

                    {/* Stock Available */}
                    <td className="py-3 px-3 w-32 text-center">
                      <div className="space-y-0.5">
                        <span className="font-black text-sm text-navy-950 block">
                          {item.stock_available ?? 0}
                        </span>
                        <span className="text-[10px] text-slate-400 block">active batches</span>
                        {item.shortage_quantity > 0 && (
                          <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 inline-block">
                            Shortage: {item.shortage_quantity}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      {getStatusBadge(item.status)}
                    </td>

                    {/* Directions & Frequency */}
                    <td className="py-3 px-4 max-w-xs">
                      <div className="space-y-1 text-xs">
                        <p className="font-bold text-navy-900 text-[11px]">{item.frequency || '1-0-1'}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.duration || '5 days'} • {item.instructions || 'After food'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          PRESCRIPTION DOCUMENT MANAGEMENT HISTORY
         ========================================================================= */}
      {activeTab === 'prescription' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-black text-navy-950">Uploaded Prescription Document History</h3>
              <p className="text-xs text-slate-500">
                Access previously analyzed prescriptions or remove obsolete records.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-xl">
              {documentsHistory.length} Stored Documents
            </span>
          </div>

          {loadingHistory ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <span className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-2" />
              <p>Loading document history...</p>
            </div>
          ) : documentsHistory.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-400">
              <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-navy-900">No prescription documents uploaded yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Upload a doctor prescription above to begin analysis.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Filename</th>
                    <th className="py-3 px-4">Upload Date & Time</th>
                    <th className="py-3 px-3">File Size</th>
                    <th className="py-3 px-3 text-center">Items Found</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documentsHistory.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          <span className="font-bold text-navy-950 truncate max-w-xs">{doc.original_filename}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {doc.created_at ? new Date(doc.created_at).toLocaleString() : 'Recent'}
                      </td>
                      <td className="py-3 px-3 font-mono font-medium text-slate-600">
                        {doc.file_size_formatted || `${Math.round((doc.file_size || 0) / 1024)} KB`}
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-navy-950">
                        {doc.items_count || 0}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          {doc.status || 'Analyzed'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDocument(doc)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                            title="View Analysis"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" />
                            <span>View</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => confirmDeleteDocument(doc)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Prescription Document"
                          >
                            <Trash2 className="w-4 h-4 text-rose-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          DISTRIBUTOR INVOICE SCANNER (Mode 2)
         ========================================================================= */}
      {activeTab === 'invoice' && invoiceItems.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-navy-950">Parsed Invoice Batches (Review & Confirm)</h3>
              <p className="text-xs text-slate-500">
                Verify batch lots, expiry dates, and costs before committing into active FEFO inventory.
              </p>
            </div>
            <button
              onClick={handleConfirmInvoiceImport}
              disabled={importingInvoice}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {importingInvoice ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Confirm & Import Batches</span>
                </>
              )}
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-3">Medicine Name</th>
                  <th className="py-3 px-3">Batch #</th>
                  <th className="py-3 px-3">Manufacturer</th>
                  <th className="py-3 px-3">Quantity</th>
                  <th className="py-3 px-3">Expiry Date</th>
                  <th className="py-3 px-3">Buy Price (₹)</th>
                  <th className="py-3 px-3">Sell Price (₹)</th>
                  <th className="py-3 px-3">Confidence</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoiceItems.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={row.medicine_name || ''}
                        onChange={(e) => {
                          const updated = [...invoiceItems];
                          updated[idx].medicine_name = e.target.value;
                          setInvoiceItems(updated);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={row.batch_number || ''}
                        onChange={(e) => {
                          const updated = [...invoiceItems];
                          updated[idx].batch_number = e.target.value.toUpperCase();
                          setInvoiceItems(updated);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="text"
                        value={row.manufacturer || ''}
                        onChange={(e) => {
                          const updated = [...invoiceItems];
                          updated[idx].manufacturer = e.target.value;
                          setInvoiceItems(updated);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                    </td>
                    <td className="py-2.5 px-3 w-20">
                      <input
                        type="number"
                        value={row.quantity || 0}
                        onChange={(e) => {
                          const updated = [...invoiceItems];
                          updated[idx].quantity = parseInt(e.target.value, 10);
                          setInvoiceItems(updated);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="date"
                        value={row.expiry_date || ''}
                        onChange={(e) => {
                          const updated = [...invoiceItems];
                          updated[idx].expiry_date = e.target.value;
                          setInvoiceItems(updated);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                    </td>
                    <td className="py-2.5 px-3 w-24">
                      <input
                        type="number"
                        step="0.01"
                        value={row.purchase_price || 0}
                        onChange={(e) => {
                          const updated = [...invoiceItems];
                          updated[idx].purchase_price = parseFloat(e.target.value);
                          setInvoiceItems(updated);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                    </td>
                    <td className="py-2.5 px-3 w-24">
                      <input
                        type="number"
                        step="0.01"
                        value={row.selling_price || 0}
                        onChange={(e) => {
                          const updated = [...invoiceItems];
                          updated[idx].selling_price = parseFloat(e.target.value);
                          setInvoiceItems(updated);
                        }}
                        className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-navy-950"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {Math.round((row.confidence || 0.9) * 100)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setInvoiceItems(invoiceItems.filter((_, i) => i !== idx))}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoice Upload History */}
      {activeTab === 'invoice' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-3">
          <h3 className="text-base font-black text-navy-950">Invoice Ingestion History</h3>
          {invoiceHistory.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No past invoice uploads found.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {invoiceHistory.map((inv) => (
                <div key={inv.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-navy-950">{inv.original_filename}</p>
                    <p className="text-slate-400 text-[11px]">
                      Uploaded: {new Date(inv.created_at).toLocaleString()} • Size: {inv.file_size_formatted || 'Standard'}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase ${
                      inv.status === 'confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {inv.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW DOCUMENT MODAL
         ========================================================================= */}
      {viewModalOpen && viewingDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-navy-950">{viewingDocument.original_filename}</h3>
                <p className="text-xs text-slate-500">
                  Size: {viewingDocument.file_size_formatted} • Uploaded: {new Date(viewingDocument.created_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider">
                Extracted Prescription Medications ({viewingDocument.items?.length || 0})
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden text-xs">
                {(viewingDocument.items || []).map((it, idx) => (
                  <div key={idx} className="p-3 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-navy-950 text-sm">{it.medicine_name} ({it.strength})</p>
                      <p className="text-slate-500 text-[11px] mt-0.5">
                        Prescribed: <strong>{it.prescribed_quantity} units</strong> • {it.frequency} • {it.duration}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                        Stock: {it.stock_available ?? 0}
                      </span>
                      {getStatusBadge(it.status)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await api.get(`/ocr/pharmacy/documents/${viewingDocument.id}/file`, {
                      responseType: 'blob',
                    });
                    const blobUrl = URL.createObjectURL(res.data);
                    window.open(blobUrl, '_blank', 'noopener,noreferrer');
                    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
                  } catch (err) {
                    setError(err.response?.data?.detail || 'Failed to open document file.');
                  }
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Open Raw Document File</span>
              </button>

              <button
                type="button"
                onClick={() => setViewModalOpen(false)}
                className="px-5 py-2 bg-navy-950 hover:bg-navy-900 text-white rounded-xl text-xs font-bold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          DELETE CONFIRMATION MODAL
         ========================================================================= */}
      {deleteModalOpen && documentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-navy-950">Delete Prescription Document?</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
              Document: <strong className="text-navy-950">{documentToDelete.original_filename}</strong> ({documentToDelete.file_size_formatted})
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteModalOpen(false);
                  setDocumentToDelete(null);
                }}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteDocument}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {deleting ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Permanently</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceOCR;
