import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Layers,
  PlusCircle,
  Search,
  Filter,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Edit2,
  RefreshCw,
  Tag,
  DollarSign,
  ArrowUpDown
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const BatchManagement = () => {
  const { t } = useTranslation();
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Edit Modal State
  const [editModal, setEditModal] = useState({ open: false, batch: null, quantity: '', sellingPrice: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchBatches = async () => {
    setLoading(true);
    try {
      let url = `/inventory/batches?page=${page}&page_size=25`;
      if (searchQuery) url += `&q=${encodeURIComponent(searchQuery)}`;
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
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchBatches();
  };

  const handleWriteOff = async (batchId) => {
    if (!window.confirm('Confirm write-off of this expired batch for regulatory disposal?')) return;
    try {
      await api.post(`/inventory/batches/${batchId}/write-off`);
      fetchBatches();
    } catch (err) {
      alert(err.response?.data?.detail || 'Write-off failed');
    }
  };

  const openEditModal = (batch) => {
    setEditModal({
      open: true,
      batch,
      quantity: batch.quantity,
      sellingPrice: batch.selling_price,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editModal.batch) return;
    setSavingEdit(true);
    try {
      await api.patch(`/inventory/batches/${editModal.batch.id}`, {
        quantity: Number(editModal.quantity),
        selling_price: Number(editModal.sellingPrice),
      });
      setEditModal({ open: false, batch: null, quantity: '', sellingPrice: '' });
      fetchBatches();
    } catch (err) {
      alert(err.response?.data?.detail || 'Update failed');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
              Lot & Batch Tracking
            </span>
            <span className="text-xs text-slate-400 font-medium">FIFO & Expiry Management</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Batch Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Detailed ledger of all physical medicine lots. Track expiration dates, lot numbers, quantities, and price points under FEFO principles.
          </p>
          <p className="text-xs text-emerald-700 font-semibold mt-1">
            💡 <strong>How to use:</strong> Search by batch number or medicine name, filter by status (active, expiring, expired), and click <em>'Edit'</em> to update quantity or selling price.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/pharmacy/add-medicine"
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Batch</span>
          </Link>
          <button
            onClick={fetchBatches}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            {[
              { key: '', label: 'All Batches' },
              { key: 'ok', label: 'Healthy Stock (>30d)' },
              { key: 'expiring_soon', label: 'Expiring Soon (≤30d)' },
              { key: 'expired', label: 'Expired' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  statusFilter === tab.key
                    ? 'bg-navy-950 text-white shadow-md'
                    : 'text-slate-500 hover:text-navy-900 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by lot number, medicine..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </form>
        </div>
      </div>

      {/* Batches Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-16 text-center">
            <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
            <p className="text-sm font-bold text-navy-900">Loading batch records...</p>
          </div>
        ) : batches.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <Layers className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="text-base font-bold text-navy-900">No batches found</p>
            <p className="text-xs text-slate-500">There are no batches matching your current filter.</p>
            <Link
              to="/pharmacy/add-medicine"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold mt-2 shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Your First Batch</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-400 uppercase tracking-wider text-[10px] font-black">
                  <th className="py-3.5 px-5">Medicine</th>
                  <th className="py-3.5 px-4">Batch / Lot</th>
                  <th className="py-3.5 px-4">Manufacturer</th>
                  <th className="py-3.5 px-4">Quantity</th>
                  <th className="py-3.5 px-4">Expiry Date</th>
                  <th className="py-3.5 px-4">Pricing</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-navy-900">{b.medicine?.name}</div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        {b.medicine?.brand || 'Generic'} ({b.medicine?.strength || 'Std'})
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                      {b.batch_number}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {b.manufacturer || 'Standard Labs'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`font-bold ${b.quantity <= 10 ? 'text-amber-600' : 'text-navy-900'}`}>
                        {b.quantity} units
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-700">{b.expiry_date}</div>
                      <div className={`text-[10px] font-bold ${
                        b.days_remaining < 0
                          ? 'text-rose-600'
                          : b.days_remaining <= 30
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                      }`}>
                        {b.days_remaining < 0
                          ? `Expired ${Math.abs(b.days_remaining)}d ago`
                          : `${b.days_remaining} days left`}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-navy-900">₹{b.selling_price?.toFixed(2)}</div>
                      <div className="text-[10px] text-slate-400">Cost: ₹{b.purchase_price?.toFixed(2)}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={b.expiry_status} size="xs" />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(b)}
                          className="p-1.5 text-slate-600 hover:text-navy-900 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit Quantity / Price"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {b.days_remaining < 1 && b.quantity > 0 && (
                          <button
                            onClick={() => handleWriteOff(b.id)}
                            className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-[10px] font-bold transition-colors"
                            title="Regulatory Write-Off"
                          >
                            Write Off
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editModal.open && editModal.batch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Stock Modification
              </span>
              <h3 className="text-base font-black text-navy-900">
                Edit Batch {editModal.batch.batch_number}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {editModal.batch.medicine?.name}
              </p>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-navy-900 uppercase tracking-wider mb-1">
                  Available Quantity (Units)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editModal.quantity}
                  onChange={(e) => setEditModal({ ...editModal, quantity: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-navy-900 uppercase tracking-wider mb-1">
                  Selling Price / MRP (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={editModal.sellingPrice}
                  onChange={(e) => setEditModal({ ...editModal, sellingPrice: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModal({ open: false, batch: null, quantity: '', sellingPrice: '' })}
                  className="px-4 py-2 text-slate-600 hover:text-navy-900 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-all"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
