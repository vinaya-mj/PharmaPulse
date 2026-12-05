import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Package,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  Trash2,
  DollarSign,
  ShoppingCart,
  History,
  Edit,
  RefreshCw,
  X,
  Clock,
  CheckCircle2,
  FileText,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  ArrowUpDown
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmModal } from '../../components/ConfirmModal';

export const PharmacyInventory = () => {
  const { t } = useTranslation();
  const [batches, setBatches] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortField, setSortField] = useState('expiry_date');
  const [sortOrder, setSortOrder] = useState('asc');
  const [loading, setLoading] = useState(true);

  // Modals state
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [writeOffModalOpen, setWriteOffModalOpen] = useState(false);

  const [selectedBatch, setSelectedBatch] = useState(null);
  const [batchHistory, setBatchHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Form states

  const [saleQty, setSaleQty] = useState(1);
  const [editForm, setEditForm] = useState({ quantity: '', selling_price: '', note: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchBatches = async () => {
    setLoading(true);
    try {
      let url = `/inventory/batches?page=${page}&page_size=${pageSize}&sort=${sortField}&order=${sortOrder}`;
      if (search) url += `&q=${encodeURIComponent(search)}`;
      if (statusFilter) url += `&status=${statusFilter}`;
      const res = await api.get(url);
      setBatches(res.data.items || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Failed to load batches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, [page, statusFilter, sortField, sortOrder]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchBatches();
  };

  // Record Sale
  const handleRecordSale = async (e) => {
    e.preventDefault();
    if (!selectedBatch) return;
    setSubmitting(true);
    setFormError('');
    try {
      await api.post(`/inventory/batches/${selectedBatch.id}/sale`, {
        quantity: parseInt(saleQty, 10),
      });
      setSaleModalOpen(false);
      fetchBatches();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Sale recording failed.');
    } finally {
      setSubmitting(false);
    }
  };

  // Edit Batch
  const handleEditBatch = async (e) => {
    e.preventDefault();
    if (!selectedBatch) return;
    setSubmitting(true);
    setFormError('');
    try {
      await api.patch(`/inventory/batches/${selectedBatch.id}`, {
        quantity: editForm.quantity !== '' ? parseInt(editForm.quantity, 10) : undefined,
        selling_price: editForm.selling_price !== '' ? parseFloat(editForm.selling_price) : undefined,
        note: editForm.note || undefined,
      });
      setEditModalOpen(false);
      fetchBatches();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to update batch.');
    } finally {
      setSubmitting(false);
    }
  };

  // Write off expired batch
  const handleWriteOff = async () => {
    if (!selectedBatch) return;
    setSubmitting(true);
    try {
      await api.post(`/inventory/batches/${selectedBatch.id}/write-off`);
      setWriteOffModalOpen(false);
      fetchBatches();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to write off batch');
    } finally {
      setSubmitting(false);
    }
  };

  // View History
  const openHistory = async (batch) => {
    setSelectedBatch(batch);
    setHistoryModalOpen(true);
    setHistoryLoading(true);
    try {
      const res = await api.get(`/inventory/batches/${batch.id}/history`);
      setBatchHistory(res.data);
    } catch (err) {
      console.error('History load error:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
              Live Pharmacy Inventory
            </span>
            <span className="text-xs text-slate-400 font-medium">FEFO Expiry Rules</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Medicine Inventory
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Monitor all medicines currently stocked in your dispensary, active batch quantities, purchase and selling prices, and expiration dates.
          </p>
          <p className="text-xs text-emerald-700 font-semibold mt-1">
            💡 <strong>How to use:</strong> Filter by low-stock or expiry status, click <em>'Dispense Sale'</em> to record counter transactions, or <em>'Edit'</em> to update selling prices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/pharmacy/add-batch"
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Register New Medicine & Batch</span>
          </Link>
          <Link
            to="/pharmacy/ocr"
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-navy-950 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border border-slate-200"
          >
            <FileText className="w-4 h-4 text-emerald-600" />
            <span>OCR Invoice</span>
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl w-full sm:w-auto overflow-x-auto text-xs font-bold">
            <button
              onClick={() => {
                setStatusFilter('');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                statusFilter === '' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              All Batches
            </button>
            <button
              onClick={() => {
                setStatusFilter('ok');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                statusFilter === 'ok' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Active (OK)
            </button>
            <button
              onClick={() => {
                setStatusFilter('expiring_soon');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                statusFilter === 'expiring_soon' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Expiring Soon
            </button>
            <button
              onClick={() => {
                setStatusFilter('expired');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                statusFilter === 'expired' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Expired
            </button>
          </div>

          {/* Search Field */}
          <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by medicine or batch #..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </form>
        </div>
      </div>

      {/* Batches Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5">Medicine & Strength</th>
                <th className="py-3.5 px-4">Batch Number</th>
                <th className="py-3.5 px-4">Quantity</th>
                <th className="py-3.5 px-4 cursor-pointer" onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}>
                  <div className="flex items-center gap-1">
                    <span>Expiry Date</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Pricing</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center text-slate-400">
                    <span className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-2" />
                    <p>Loading inventory...</p>
                  </td>
                </tr>
              ) : batches.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center text-slate-400">
                    <Package className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                    <p className="font-semibold text-slate-600">No medicine batches match your criteria</p>
                  </td>
                </tr>
              ) : (
                batches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5">
                      <p className="font-bold text-navy-900 text-sm">{b.medicine?.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {b.medicine?.strength || ''} • {b.manufacturer}
                      </p>
                    </td>
                    <td className="py-4 px-4 font-mono font-bold text-slate-700">
                      {b.batch_number}
                    </td>
                    <td className="py-4 px-4">
                      <span className="font-black text-navy-900 text-sm">{b.quantity}</span>{' '}
                      <span className="text-[10px] text-slate-400">units</span>
                    </td>
                    <td className="py-4 px-4 font-semibold text-slate-700">
                      {new Date(b.expiry_date).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-4">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-slate-500 text-[10px] block">Buy: ₹{b.purchase_price}</span>
                      <span className="font-bold text-navy-900 text-xs block">Sell: ₹{b.selling_price}</span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Record Sale button if non-expired and stock > 0 */}
                        {b.status !== 'expired' && b.quantity > 0 && (
                          <button
                            onClick={() => {
                              setSelectedBatch(b);
                              setSaleQty(1);
                              setFormError('');
                              setSaleModalOpen(true);
                            }}
                            className="p-2 text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors"
                            title="Record Dispensation / Sale"
                          >
                            <ShoppingCart className="w-4 h-4" />
                          </button>
                        )}

                        {/* Edit details */}
                        <button
                          onClick={() => {
                            setSelectedBatch(b);
                            setEditForm({
                              quantity: b.quantity,
                              selling_price: b.selling_price,
                              note: '',
                            });
                            setFormError('');
                            setEditModalOpen(true);
                          }}
                          className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors"
                          title="Edit Quantity / Price"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        {/* History */}
                        <button
                          onClick={() => openHistory(b)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                          title="Audit History"
                        >
                          <History className="w-4 h-4" />
                        </button>

                        {/* Write off if expired */}
                        {b.status === 'expired' && b.quantity > 0 && (
                          <button
                            onClick={() => {
                              setSelectedBatch(b);
                              setWriteOffModalOpen(true);
                            }}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                            title="Write Off Expired Stock"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination footer */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Total: <strong>{total}</strong> batches registered</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-navy-900">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Record Sale Modal */}
      {saleModalOpen && selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="text-base font-black text-navy-900">Record Medicine Dispensation</h3>
            <p className="text-xs text-slate-500 mt-1">
              Batch: <strong className="font-mono">{selectedBatch.batch_number}</strong> ({selectedBatch.medicine?.name})
            </p>

            {formError && (
              <div className="mt-3 p-3 bg-rose-50 text-rose-700 text-xs rounded-xl">
                {formError}
              </div>
            )}

            <form onSubmit={handleRecordSale} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy-900 uppercase mb-1">
                  Units Sold (Max: {selectedBatch.quantity})
                </label>
                <input
                  type="number"
                  min="1"
                  max={selectedBatch.quantity}
                  required
                  value={saleQty}
                  onChange={(e) => setSaleQty(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-xl text-xs flex justify-between font-bold text-navy-900">
                <span>Total Billing:</span>
                <span className="text-emerald-700 font-black">
                  ₹{(saleQty * (selectedBatch.selling_price || 0)).toFixed(2)}
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSaleModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md"
                >
                  {submitting ? 'Updating...' : 'Confirm Dispensation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editModalOpen && selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="text-base font-black text-navy-900">Modify Batch Record</h3>
            <p className="text-xs text-slate-500 mt-1">
              {selectedBatch.medicine?.name} - {selectedBatch.batch_number}
            </p>

            <form onSubmit={handleEditBatch} className="mt-4 space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-navy-900 uppercase mb-1">Current Stock Quantity</label>
                <input
                  type="number"
                  value={editForm.quantity}
                  onChange={(e) => setEditForm({ ...editForm, quantity: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-navy-900 uppercase mb-1">Selling Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editForm.selling_price}
                  onChange={(e) => setEditForm({ ...editForm, selling_price: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-navy-900 uppercase mb-1">Audit Adjustment Note</label>
                <input
                  type="text"
                  value={editForm.note}
                  onChange={(e) => setEditForm({ ...editForm, note: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  placeholder="Physical inventory recount..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-navy-900 hover:bg-navy-800 text-white font-bold rounded-xl"
                >
                  {submitting ? 'Saving...' : 'Apply Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {historyModalOpen && selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-navy-900">Batch Transaction History</h3>
                <p className="text-xs text-slate-500">
                  Batch: <strong>{selectedBatch.batch_number}</strong>
                </p>
              </div>
              <button onClick={() => setHistoryModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {historyLoading ? (
                <div className="p-8 text-center text-slate-400">Loading audit trail...</div>
              ) : batchHistory.length === 0 ? (
                <div className="p-8 text-center text-slate-400">No transactions recorded for this batch.</div>
              ) : (
                batchHistory.map((tx) => (
                  <div key={tx.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-bold text-navy-900 uppercase text-[10px] bg-slate-200 px-2 py-0.5 rounded-md">
                        {tx.txn_type}
                      </span>
                      <p className="text-slate-500 mt-1">{tx.note || 'Regular transaction'}</p>
                      <span className="text-[10px] text-slate-400">
                        {new Date(tx.created_at).toLocaleString()}
                      </span>
                    </div>
                    <span className={`font-black text-sm ${tx.quantity_change > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {tx.quantity_change > 0 ? `+${tx.quantity_change}` : tx.quantity_change}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Write Off Confirmation Modal */}
      <ConfirmModal
        isOpen={writeOffModalOpen}
        title="Quarantine & Write Off Expired Batch"
        message={`Confirm write-off of ${selectedBatch?.quantity} units of batch ${selectedBatch?.batch_number}. Expired stock will be removed from dispensable inventory and logged for regulatory disposal.`}
        confirmLabel="Confirm Write-Off"
        isDestructive={true}
        loading={submitting}
        onConfirm={handleWriteOff}
        onCancel={() => setWriteOffModalOpen(false)}
      />
    </div>
  );
};
