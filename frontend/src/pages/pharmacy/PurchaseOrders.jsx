import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Plus,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  Sparkles,
  TrendingUp,
  Building2,
  Calendar,
  DollarSign,
  ChevronRight,
  Package,
  Layers,
  RefreshCw,
  AlertTriangle,
  ShieldAlert,
  Search,
  Trash2,
  Info,
  Check,
  AlertCircle
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const PurchaseOrders = () => {
  const [orders, setOrders] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [availableMedicines, setAvailableMedicines] = useState([]);
  const [leadTimeDays, setLeadTimeDays] = useState(3);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('shortlist'); // 'shortlist' or 'orders'
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  // Shortlist selection state: { [medId]: { selected: boolean, quantity: number, unit_price: number, name: string, brand: string } }
  const [selectedItems, setSelectedItems] = useState({});
  const [filterRisk, setFilterRisk] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // PO creation form state
  const [supplierName, setSupplierName] = useState('MedSupply National Dist.');
  const [customSupplier, setCustomSupplier] = useState('');
  const [poNotes, setPoNotes] = useState('');
  const [poItems, setPoItems] = useState([]);

  // Manual medicine picker within modal
  const [manualSearch, setManualSearch] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ordersRes, recsRes, medsRes] = await Promise.all([
        api.get('/pharmacy/purchase-orders'),
        api.get('/pharmacy/purchase-orders/recommendations'),
        api.get('/medicines?limit=200'),
      ]);
      setOrders(ordersRes.data || []);
      const recs = recsRes.data?.recommendations || [];
      setRecommendations(recs);
      setLeadTimeDays(recsRes.data?.lead_time_days || 3);
      setAvailableMedicines(medsRes.data?.items || medsRes.data || []);

      // Initialize selectedItems with critical stockouts checked by default
      const initialSelected = {};
      recs.forEach((r) => {
        const isCritical = r.current_stock === 0 || r.urgency === 'critical';
        initialSelected[r.medicine_id] = {
          selected: isCritical,
          quantity: r.suggested_reorder_qty || 30,
          unit_price: r.estimated_unit_price || 25.0,
          name: r.medicine_name,
          brand: r.brand || '',
          strength: r.strength || '',
        };
      });
      setSelectedItems(initialSelected);
    } catch (err) {
      console.error('Failed to load purchase order data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleSelect = (medId) => {
    setSelectedItems((prev) => {
      const curr = prev[medId];
      if (!curr) return prev;
      return {
        ...prev,
        [medId]: {
          ...curr,
          selected: !curr.selected,
        },
      };
    });
  };

  const handleQuantityChange = (medId, newQty) => {
    const parsed = Math.max(1, parseInt(newQty, 10) || 1);
    setSelectedItems((prev) => {
      const curr = prev[medId];
      if (!curr) return prev;
      return {
        ...prev,
        [medId]: {
          ...curr,
          quantity: parsed,
        },
      };
    });
  };

  const handleSelectAll = (select = true) => {
    setSelectedItems((prev) => {
      const updated = { ...prev };
      Object.keys(updated).forEach((id) => {
        updated[id].selected = select;
      });
      return updated;
    });
  };

  const openCreateModalWithSelected = () => {
    const itemsToOrder = [];
    Object.entries(selectedItems).forEach(([medId, info]) => {
      if (info.selected) {
        itemsToOrder.push({
          medicine_id: medId,
          medicine_name: info.name,
          brand: info.brand,
          strength: info.strength,
          quantity: info.quantity,
          unit_price: info.unit_price,
        });
      }
    });

    if (itemsToOrder.length === 0) {
      alert('Please select at least one medicine from the shortlist to create a purchase order.');
      return;
    }

    setPoItems(itemsToOrder);
    setPoNotes(`Automated restocking based on lead time (${leadTimeDays}d) and burn rate analysis.`);
    setCreateModalOpen(true);
  };

  const handleAddManualItem = (medicine) => {
    if (poItems.some((i) => String(i.medicine_id) === String(medicine.id))) {
      alert(`${medicine.name} is already in the purchase order.`);
      return;
    }
    setPoItems((prev) => [
      ...prev,
      {
        medicine_id: String(medicine.id),
        medicine_name: medicine.name,
        brand: medicine.brand || 'Generic',
        strength: medicine.strength || '',
        quantity: 30,
        unit_price: 25.0,
      },
    ]);
    setManualSearch('');
  };

  const handleRemovePoItem = (index) => {
    setPoItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePoItemChange = (index, field, value) => {
    setPoItems((prev) => {
      const updated = [...prev];
      if (field === 'quantity') {
        updated[index].quantity = Math.max(1, parseInt(value, 10) || 1);
      } else if (field === 'unit_price') {
        updated[index].unit_price = Math.max(0, parseFloat(value) || 0);
      }
      return updated;
    });
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (poItems.length === 0) {
      alert('Purchase order must contain at least one line item.');
      return;
    }

    const finalSupplier = supplierName === 'custom' ? customSupplier.trim() : supplierName;
    if (!finalSupplier) {
      alert('Please specify a valid supplier/distributor name.');
      return;
    }

    setActionLoading('create');
    try {
      const payload = {
        supplier_name: finalSupplier,
        notes: poNotes,
        items: poItems.map((itm) => ({
          medicine_id: parseInt(itm.medicine_id, 10),
          quantity: parseInt(itm.quantity, 10),
          unit_price: parseFloat(itm.unit_price),
        })),
      };

      const res = await api.post('/pharmacy/purchase-orders', payload);
      alert(res.data?.message || 'Purchase order created and issued successfully!');
      setCreateModalOpen(false);
      setActiveTab('orders');
      await fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to create purchase order. Please check data.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStatusUpdate = async (orderId, newStatus) => {
    if (newStatus === 'received') {
      const confirmReceive = window.confirm(
        'Confirm receipt of shipment? All ordered quantities will automatically be credited to your active pharmacy inventory batches under FEFO rules.'
      );
      if (!confirmReceive) return;
    }

    setActionLoading(orderId);
    try {
      await api.patch(`/pharmacy/purchase-orders/${orderId}/status`, {
        status: newStatus,
      });
      await fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update order status');
    } finally {
      setActionLoading(null);
    }
  };

  // Filter recommendations
  const filteredRecs = recommendations.filter((r) => {
    const matchesRisk = !filterRisk || r.risk_level?.toLowerCase() === filterRisk.toLowerCase() || r.urgency?.toLowerCase() === filterRisk.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      r.medicine_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.brand?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.composition?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRisk && matchesSearch;
  });

  const selectedCount = Object.values(selectedItems).filter((i) => i.selected).length;
  const selectedTotalEstimate = Object.entries(selectedItems)
    .filter(([_, i]) => i.selected)
    .reduce((sum, [_, i]) => sum + (i.quantity * i.unit_price), 0);

  const poTotalAmount = poItems.reduce((acc, itm) => acc + (itm.quantity * itm.unit_price), 0);

  return (
    <div className="space-y-6">
      {/* Page Header Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold">
            <ShoppingCart className="w-3.5 h-3.5 text-emerald-400" />
            Smart Inventory Replenishment Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Smart Purchase Orders
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Automated restock recommendations calculated from current stock, 30-day consumption velocity, and supplier lead times ({leadTimeDays} days). Received orders credit inventory automatically without duplicates.
          </p>
          <div className="flex items-center gap-3 text-xs text-slate-400 pt-1">
            <span>💡 <strong>Workflow:</strong> 1. Review shortlist ➔ 2. Select items & quantities ➔ 3. Issue PO ➔ 4. Receive shipment & auto-credit batches.</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-all"
            title="Refresh database"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => {
              setPoItems([]);
              setCreateModalOpen(true);
            }}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Blank Purchase Order</span>
          </button>
          {selectedCount > 0 && (
            <button
              onClick={openCreateModalWithSelected}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer animate-pulse"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Create PO with Selected ({selectedCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('shortlist')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'shortlist'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>Smart Restock Shortlist</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
            {recommendations.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'orders'
              ? 'bg-navy-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Truck className="w-4 h-4 text-blue-400" />
          <span>Active Purchase Orders</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-700 font-mono">
            {orders.length}
          </span>
        </button>
      </div>

      {/* ================= TAB 1: SMART RESTOCK SHORTLIST ================= */}
      {activeTab === 'shortlist' && (
        <div className="space-y-6">
          {/* Controls Bar: Filters & Search */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">Risk Filter:</span>
              <button
                onClick={() => setFilterRisk('')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterRisk === '' ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({recommendations.length})
              </button>
              <button
                onClick={() => setFilterRisk('critical')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterRisk === 'critical' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                Critical Stockouts ({recommendations.filter((r) => r.current_stock === 0 || r.urgency === 'critical').length})
              </button>
              <button
                onClick={() => setFilterRisk('high')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterRisk === 'high' ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                }`}
              >
                High Risk ({recommendations.filter((r) => r.urgency === 'high').length})
              </button>
              <button
                onClick={() => setFilterRisk('medium')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filterRisk === 'medium' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
              >
                Medium ({recommendations.filter((r) => r.urgency === 'medium').length})
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search shortlist medicines..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                onClick={() => handleSelectAll(true)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer"
              >
                Select All
              </button>
              <button
                onClick={() => handleSelectAll(false)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer"
              >
                Deselect All
              </button>
            </div>
          </div>

          {/* Shortlist Items Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            {loading ? (
              <div className="p-16 text-center">
                <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
                <p className="text-xs font-bold text-slate-500">Analyzing stock levels and lead-time safety buffers...</p>
              </div>
            ) : filteredRecs.length === 0 ? (
              <div className="p-16 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h3 className="font-bold text-navy-900 text-base">All Medicines Adequately Stocked!</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  No medicines currently meet replenishment triggers. You can always click "Blank Purchase Order" to manually order any catalogue item.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-3.5 px-4 w-10">Select</th>
                      <th className="py-3.5 px-4">Medicine Details</th>
                      <th className="py-3.5 px-4">Current Stock</th>
                      <th className="py-3.5 px-4">Days Left</th>
                      <th className="py-3.5 px-4">Daily Sales</th>
                      <th className="py-3.5 px-4">Reason & Risk</th>
                      <th className="py-3.5 px-4">Order Quantity</th>
                      <th className="py-3.5 px-4">Est. Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecs.map((rec) => {
                      const itemState = selectedItems[rec.medicine_id] || {
                        selected: false,
                        quantity: rec.suggested_reorder_qty || 30,
                        unit_price: rec.estimated_unit_price || 25.0,
                      };
                      const isSelected = itemState.selected;

                      return (
                        <tr
                          key={rec.medicine_id}
                          className={`transition-colors ${isSelected ? 'bg-emerald-50/40' : 'hover:bg-slate-50/60'}`}
                        >
                          <td className="py-3.5 px-4">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(rec.medicine_id)}
                              className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-extrabold text-navy-950 text-sm">{rec.medicine_name}</p>
                            <p className="text-[10px] text-slate-400">
                              {rec.brand || 'Generic'} • {rec.strength || rec.category || ''}
                            </p>
                            {rec.pending_inbound_qty > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md mt-1">
                                <Truck className="w-3 h-3" />
                                {rec.pending_inbound_qty} units already in pending PO
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold">
                            {rec.current_stock === 0 ? (
                              <span className="text-rose-600 font-black">0 (OUT)</span>
                            ) : (
                              <span className="text-navy-900">{rec.current_stock} units</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold">
                            <span
                              className={
                                rec.days_of_supply <= 2
                                  ? 'text-rose-600'
                                  : rec.days_of_supply <= 5
                                  ? 'text-amber-600'
                                  : 'text-emerald-700'
                              }
                            >
                              {rec.days_of_supply} days
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {rec.has_historical_sales ? (
                              <span className="font-mono text-slate-700 font-bold">{rec.daily_burn_rate}/day</span>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Threshold-based (no history)</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            <div className="space-y-1">
                              <StatusBadge status={rec.urgency || rec.risk_level?.toLowerCase() || 'medium'} size="xs" />
                              <p className="text-[11px] text-slate-600 leading-tight">
                                {rec.reason || 'Restock recommended'}
                              </p>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min="1"
                                value={itemState.quantity}
                                onChange={(e) => handleQuantityChange(rec.medicine_id, e.target.value)}
                                className="w-20 px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                              <span className="text-slate-400 text-[10px]">units</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-extrabold text-emerald-800">
                            ₹{(itemState.quantity * itemState.unit_price).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Bottom Selection Sticky Action Bar */}
            {selectedCount > 0 && (
              <div className="p-4 bg-navy-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-navy-800">
                <div className="flex items-center gap-4 text-xs">
                  <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full font-bold">
                    {selectedCount} Medicines Selected
                  </span>
                  <span className="text-slate-300">
                    Estimated Total: <strong className="font-mono text-emerald-400 text-sm">₹{selectedTotalEstimate.toFixed(2)}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleSelectAll(false)}
                    className="px-3 py-2 text-slate-400 hover:text-white text-xs font-semibold"
                  >
                    Clear Selection
                  </button>
                  <button
                    onClick={openCreateModalWithSelected}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-extrabold transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Generate Purchase Order with {selectedCount} Items</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: ACTIVE PURCHASE ORDERS ================= */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <Truck className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="font-bold text-navy-900 text-base">No Purchase Orders Issued Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Generate your first order using the Smart Restock Shortlist or click "Blank Purchase Order" above.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((po) => (
                <div
                  key={po.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4 hover:border-slate-300 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-black text-navy-950 text-base">{po.po_number}</span>
                        <StatusBadge status={po.status} size="xs" />
                        <span className="text-xs text-slate-500 font-mono">
                          {String(po.created_at || '').slice(0, 10)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        Supplier: <strong className="text-navy-900">{po.supplier_name}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Amount</span>
                        <span className="text-base font-black text-emerald-800 font-mono">
                          ₹{parseFloat(po.total_amount || 0).toFixed(2)}
                        </span>
                      </div>

                      {/* Action buttons based on status */}
                      {po.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleStatusUpdate(po.id, 'ordered')}
                            disabled={actionLoading === po.id}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Mark Ordered / Issued</span>
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(po.id, 'cancelled')}
                            disabled={actionLoading === po.id}
                            className="px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}

                      {po.status === 'ordered' && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleStatusUpdate(po.id, 'received')}
                            disabled={actionLoading === po.id}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Receive Shipment & Credit Stock</span>
                          </button>
                        </div>
                      )}

                      {po.status === 'received' && (
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Stock Credited to Batches</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Order Line Items */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider block">
                      Ordered Items ({po.items?.length || 0})
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {po.items?.map((itm, i) => (
                        <div key={i} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold text-navy-950">{itm.medicine_name}</p>
                            <p className="text-[10px] text-slate-500">Qty: {itm.quantity} units @ ₹{itm.unit_price}</p>
                          </div>
                          <span className="font-mono font-bold text-emerald-800">
                            ₹{parseFloat(itm.total_price || 0).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {po.notes && (
                    <p className="text-xs text-slate-500 italic pt-1">Notes: "{po.notes}"</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= CREATE / EDIT PURCHASE ORDER MODAL ================= */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="font-black text-navy-950 text-lg">Create & Issue Purchase Order</h3>
                <p className="text-xs text-slate-500">
                  Confirm line items, adjust quantities, choose your distributor, and issue the PO.
                </p>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-2 text-slate-400 hover:text-navy-900 rounded-xl"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateOrder} className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Supplier Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Supplier / Distributor</label>
                  <select
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="MedSupply National Dist.">MedSupply National Dist.</option>
                    <option value="Apollo Pharma Logistics">Apollo Pharma Logistics</option>
                    <option value="Cipla Direct Distribution">Cipla Direct Distribution</option>
                    <option value="SunPharma Regional Depot">SunPharma Regional Depot</option>
                    <option value="Reddy Labs Supplies">Dr. Reddy's Regional Distributor</option>
                    <option value="custom">+ Other / Custom Supplier</option>
                  </select>
                </div>

                {supplierName === 'custom' && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Enter Distributor Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Karnataka Med Agency"
                      value={customSupplier}
                      onChange={(e) => setCustomSupplier(e.target.value)}
                      className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                )}
              </div>

              {/* Add Manual Medicine Search Dropdown */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Add Additional Medicine to PO
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search catalogue by name or composition to add..."
                    value={manualSearch}
                    onChange={(e) => setManualSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {manualSearch && (
                  <div className="max-h-40 overflow-y-auto bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 shadow-lg mt-1">
                    {availableMedicines
                      .filter(
                        (m) =>
                          m.name.toLowerCase().includes(manualSearch.toLowerCase()) ||
                          m.composition?.toLowerCase().includes(manualSearch.toLowerCase())
                      )
                      .slice(0, 6)
                      .map((med) => (
                        <div
                          key={med.id}
                          onClick={() => handleAddManualItem(med)}
                          className="p-2.5 hover:bg-emerald-50 cursor-pointer flex items-center justify-between text-xs transition-colors"
                        >
                          <div>
                            <p className="font-bold text-navy-950">{med.name}</p>
                            <p className="text-[10px] text-slate-400">{med.brand || 'Generic'} • {med.strength || ''}</p>
                          </div>
                          <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                            <Plus className="w-3.5 h-3.5" /> Add
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Line Items Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-navy-950 text-xs uppercase tracking-wider">
                    Order Line Items ({poItems.length})
                  </h4>
                  <span className="text-xs font-bold text-emerald-800">
                    Subtotal: ₹{poTotalAmount.toFixed(2)}
                  </span>
                </div>

                {poItems.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400">
                    No medicines in this purchase order yet. Search above to add items.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                    {poItems.map((itm, idx) => (
                      <div key={idx} className="p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-0.5 flex-1">
                          <p className="font-bold text-navy-950">{itm.medicine_name}</p>
                          <p className="text-[10px] text-slate-400">{itm.brand} • {itm.strength}</p>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400 font-bold">Qty:</span>
                            <input
                              type="number"
                              min="1"
                              value={itm.quantity}
                              onChange={(e) => handlePoItemChange(idx, 'quantity', e.target.value)}
                              className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-xs text-navy-900"
                            />
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400 font-bold">Price ₹:</span>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              value={itm.unit_price}
                              onChange={(e) => handlePoItemChange(idx, 'unit_price', e.target.value)}
                              className="w-20 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-xs text-navy-900"
                            />
                          </div>

                          <span className="font-mono font-bold text-emerald-800 w-24 text-right">
                            ₹{(itm.quantity * itm.unit_price).toFixed(2)}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleRemovePoItem(idx)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Remove line item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Order Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Order Notes / Instructions</label>
                <textarea
                  rows="2"
                  value={poNotes}
                  onChange={(e) => setPoNotes(e.target.value)}
                  placeholder="e.g. Urgent delivery required. Shelf life must exceed 18 months."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Grand Total</span>
                  <span className="text-lg font-black text-emerald-800 font-mono">
                    ₹{poTotalAmount.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="px-4 py-2.5 text-slate-500 hover:text-navy-900 text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading === 'create' || poItems.length === 0}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{actionLoading === 'create' ? 'Issuing Order...' : 'Confirm & Issue Purchase Order'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
