import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ShoppingCart,
  Package,
  CheckCircle2,
  AlertCircle,
  Clock,
  DollarSign,
  Layers,
  ArrowRight,
  RefreshCw,
  Search,
  Receipt
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const SalesManagement = () => {
  const { t } = useTranslation();
  const [batches, setBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [saleQuantity, setSaleQuantity] = useState(1);
  const [recentSales, setRecentSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dispensing, setDispensing] = useState(false);
  const [feedback, setFeedback] = useState({ type: null, message: '' });

  const fetchStock = async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/batches?status=ok&page_size=100');
      const items = res.data.items || [];
      // Filter batches with stock > 0
      const available = items.filter((b) => b.quantity > 0 && b.days_remaining > 0);
      setBatches(available);
      if (available.length > 0 && !selectedBatchId) {
        setSelectedBatchId(available[0].id);
      }
    } catch (err) {
      console.error('Failed to load inventory for sales:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();
  }, []);

  const selectedBatch = batches.find((b) => b.id === Number(selectedBatchId));

  const handleDispense = async (e) => {
    e.preventDefault();
    setFeedback({ type: null, message: '' });

    if (!selectedBatch) {
      setFeedback({ type: 'error', message: 'Please select a batch to dispense.' });
      return;
    }

    if (saleQuantity > selectedBatch.quantity) {
      setFeedback({
        type: 'error',
        message: `Only ${selectedBatch.quantity} units are available in this batch.`,
      });
      return;
    }

    setDispensing(true);
    try {
      const res = await api.post(`/inventory/batches/${selectedBatch.id}/sale`, {
        quantity: Number(saleQuantity),
      });

      const totalAmount = Number(saleQuantity) * (selectedBatch.selling_price || 0);

      // Record in recent sales list
      const newSale = {
        id: Date.now(),
        medicineName: selectedBatch.medicine?.name,
        batchNumber: selectedBatch.batch_number,
        quantity: Number(saleQuantity),
        totalAmount,
        time: new Date().toLocaleTimeString(),
      };
      setRecentSales((prev) => [newSale, ...prev]);

      setFeedback({
        type: 'success',
        message: `Successfully dispensed ${saleQuantity} units of ${selectedBatch.medicine?.name} (₹${totalAmount.toFixed(2)})!`,
      });

      // Refresh stock
      fetchStock();
      setSaleQuantity(1);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.detail || 'Failed to record sale.',
      });
    } finally {
      setDispensing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
              Dispensary Counter
            </span>
            <span className="text-xs text-slate-400 font-medium">Point of Sale & Stock Deduction</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Sales Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Dispense prescription and OTC medicines, record counter walk-in transactions, and automatically decrement batch inventory using First-Expired First-Out (FEFO) rules.
          </p>
          <p className="text-xs text-emerald-700 font-semibold mt-1">
            💡 <strong>How to use:</strong> Select an active inventory batch, enter the sale quantity, and click <em>'Confirm & Dispense Sale'</em> to log transaction revenue and deduct units.
          </p>
        </div>

        <button
          onClick={fetchStock}
          disabled={loading}
          className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl transition-all self-start sm:self-auto flex items-center gap-2 text-xs font-bold"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Stock</span>
        </button>
      </div>

      {/* Main Grid: Dispense Form + Sales Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Dispense Form (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-100">
              <ShoppingCart className="w-5 h-5 text-emerald-600" />
              <h2 className="font-black text-navy-900 text-base">New Prescription Dispense</h2>
            </div>

            {feedback.message && (
              <div
                className={`mb-4 p-3.5 rounded-2xl border text-xs flex items-center gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <form onSubmit={handleDispense} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                  Select Medicine Batch *
                </label>
                {batches.length === 0 ? (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800">
                    No active stock available to dispense. Please add inventory batches first.
                  </div>
                ) : (
                  <select
                    required
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-navy-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.medicine?.name} | Lot: {b.batch_number} (Qty: {b.quantity}) - ₹{b.selling_price}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {selectedBatch && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Batch Number:</span>
                    <strong className="font-mono text-navy-900">{selectedBatch.batch_number}</strong>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Available In Stock:</span>
                    <strong className="text-emerald-700 font-bold">{selectedBatch.quantity} units</strong>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Unit Price (MRP):</span>
                    <strong className="text-navy-900">₹{selectedBatch.selling_price?.toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Expiry Date:</span>
                    <span className="font-medium text-slate-700">{selectedBatch.expiry_date} ({selectedBatch.days_remaining}d remaining)</span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                  Quantity to Dispense *
                </label>
                <div className="relative">
                  <Layers className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={1}
                    max={selectedBatch ? selectedBatch.quantity : 1}
                    required
                    value={saleQuantity}
                    onChange={(e) => setSaleQuantity(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {selectedBatch && (
                <div className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-900">Total Bill Amount:</span>
                  <span className="font-black text-navy-900 text-sm">
                    ₹{(Number(saleQuantity) * (selectedBatch.selling_price || 0)).toFixed(2)}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={dispensing || batches.length === 0}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {dispensing ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Receipt className="w-4 h-4" />
                    <span>Complete Sale & Deduct Stock</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Recent Transactions Column (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <h2 className="font-black text-navy-900 text-base">Session Sales Ledger</h2>
              </div>
              <span className="text-xs font-bold text-slate-500">
                {recentSales.length} recorded
              </span>
            </div>

            {recentSales.length === 0 ? (
              <div className="p-16 text-center bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                <ShoppingCart className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-navy-900">No sales recorded yet this session</p>
                <p className="text-[11px] text-slate-500">
                  Select a medicine batch on the left and submit to record counter transactions.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between"
                  >
                    <div>
                      <h4 className="font-bold text-navy-900 text-xs">{sale.medicineName}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Lot: {sale.batchNumber} • Qty: <strong>{sale.quantity}</strong>
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{sale.time}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-emerald-700 text-xs block">
                        ₹{sale.totalAmount.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">Billed</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400">
              All transactions automatically train the AI demand forecasting engine.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
