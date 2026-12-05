import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  Plus,
  RefreshCw,
  Building2,
  Package,
  CheckCircle2,
  XCircle,
  Search,
  Calendar,
  Check
} from 'lucide-react';
import api from '../../api/client';

export const MedicineRecallMonitoring = () => {
  const [recalls, setRecalls] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmStep, setConfirmStep] = useState(false);

  // Recall modal state
  const [medSearch, setMedSearch] = useState('');
  const [medicineId, setMedicineId] = useState('');
  const [batches, setBatches] = useState([]);
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [batchNumber, setBatchNumber] = useState('');
  const [reason, setReason] = useState('');
  const [severity, setSeverity] = useState('High');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [recallsRes, medsRes] = await Promise.all([
        api.get('/admin/recalls'),
        api.get('/medicines?limit=0'),
      ]);
      setRecalls(Array.isArray(recallsRes.data) ? recallsRes.data : recallsRes.data?.recalls || []);
      setMedicines(Array.isArray(medsRes.data) ? medsRes.data : medsRes.data?.items || []);
    } catch (err) {
      console.error('Failed to load recalls:', err);
      setError(err.response?.data?.detail || 'Failed to load recall directives or medicine catalog.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Dynamically load actual batches when a medicine is selected
  useEffect(() => {
    if (!medicineId) {
      setBatches([]);
      setBatchNumber('');
      return;
    }
    let active = true;
    const loadBatches = async () => {
      setBatchesLoading(true);
      setBatchNumber('');
      try {
        const res = await api.get(`/admin/recalls/medicines/${medicineId}/batches`);
        if (active) {
          setBatches(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.error('Failed to load batches:', err);
        if (active) setBatches([]);
      } finally {
        if (active) setBatchesLoading(false);
      }
    };
    loadBatches();
    return () => {
      active = false;
    };
  }, [medicineId]);

  const filteredMedicines = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    if (!q) return medicines;
    return medicines.filter((m) => {
      const hay = `${m.name || ''} ${m.generic_name || ''} ${m.brand || ''} ${m.strength || ''} ${m.category || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [medicines, medSearch]);

  const selectedMedicine = useMemo(
    () => medicines.find((m) => String(m.id) === String(medicineId)) || null,
    [medicines, medicineId]
  );

  const selectedBatchRows = useMemo(() => {
    if (!batchNumber.trim()) return [];
    const target = batchNumber.trim().toUpperCase();
    if (target === 'ALL') return batches;
    return batches.filter((b) => String(b.batch_number || '').toUpperCase() === target);
  }, [batches, batchNumber]);

  const resetModal = () => {
    setModalOpen(false);
    setConfirmStep(false);
    setMedSearch('');
    setMedicineId('');
    setBatches([]);
    setBatchNumber('');
    setReason('');
    setSeverity('High');
  };

  const handleOpenConfirm = (e) => {
    e.preventDefault();
    if (!medicineId || !batchNumber.trim() || !reason.trim()) {
      setError('Please select a medicine, select or enter a batch number, and provide a recall reason.');
      return;
    }
    setError('');
    setConfirmStep(true);
  };

  const handleConfirmRecall = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/admin/recalls', {
        medicine_id: parseInt(medicineId, 10),
        batch_number: batchNumber.trim(),
        reason: reason.trim(),
        severity,
      });

      setSuccessMsg(
        res.data?.message ||
          `Recall order issued! ${res.data?.affected_pharmacies_count || 0} pharmacies notified and ${res.data?.affected_units_count || 0} units quarantined.`
      );
      resetModal();
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to issue recall order.');
      setConfirmStep(false);
    } finally {
      setSubmitting(false);
    }
  };

  const getSeverityBadge = (sev) => {
    switch (sev?.toLowerCase()) {
      case 'critical':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            CLASS I (CRITICAL)
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            CLASS II (HIGH)
          </span>
        );
      case 'moderate':
      case 'medium':
      case 'low':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-300">
            CLASS III (MODERATE)
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-rose-950 via-navy-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-full text-xs font-bold mb-3">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            Regulatory Safety Compliance
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Medicine Batch Recall Monitoring
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 leading-relaxed">
            Issue emergency recall directives by selecting any medicine from the Central Catalog and its specific affected batch. Unrelated batches remain available.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setError('');
              setSuccessMsg('');
              setModalOpen(true);
            }}
            className="px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-bold transition-all shadow-lg flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Issue New Batch Recall</span>
          </button>
        </div>

        <div className="absolute right-0 top-0 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {error && !modalOpen && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-emerald-700 font-bold text-xs">
            Dismiss
          </button>
        </div>
      )}

      {/* Recalls List Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-navy-950 text-sm">Active & Historical Recall Orders</h3>
            <p className="text-xs text-slate-500">Real-time quarantine audit trail ({recalls.length} directives)</p>
          </div>
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
            title="Reload recalls"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-rose-600' : ''}`} />
          </button>
        </div>

        {loading ? (
          <div className="py-20 text-center space-y-3">
            <span className="w-8 h-8 border-3 border-rose-600 border-t-transparent rounded-full animate-spin inline-block" />
            <p className="text-xs font-bold text-slate-600">Loading regulatory recall history...</p>
          </div>
        ) : recalls.length === 0 ? (
          <div className="py-16 text-center space-y-2 text-slate-400">
            <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500/60" />
            <p className="text-sm font-bold text-slate-700">No Active Recall Directives</p>
            <p className="text-xs">All circulating medicine batches are currently cleared for distribution.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase">
                <tr>
                  <th className="py-3.5 px-5">Recall Code</th>
                  <th className="py-3.5 px-4">Medicine & Brand</th>
                  <th className="py-3.5 px-4">Batch Number</th>
                  <th className="py-3.5 px-4">Severity</th>
                  <th className="py-3.5 px-4">Reason</th>
                  <th className="py-3.5 px-4">Impact</th>
                  <th className="py-3.5 px-5">Enforcement Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recalls.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-5 font-mono font-bold text-navy-900">{r.recall_code}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-950">{r.medicine_name}</p>
                      {r.brand && <p className="text-[11px] text-slate-500">{r.brand}</p>}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-rose-700 bg-rose-50/40">
                      #{r.batch_number}
                    </td>
                    <td className="py-3.5 px-4">{getSeverityBadge(r.severity)}</td>
                    <td className="py-3.5 px-4 max-w-xs text-slate-600">{r.reason}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-0.5 text-[11px]">
                        <span className="font-bold text-navy-900 flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-slate-400" />
                          {r.affected_pharmacies_count || 0} Pharmacies
                        </span>
                        <span className="text-slate-500 flex items-center gap-1">
                          <Package className="w-3 h-3 text-slate-400" />
                          {r.affected_units_count || 0} Units
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                        BLOCKED FROM SEARCH &amp; SALE
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Issue Recall Directive Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-navy-950 text-base flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                {confirmStep ? 'Confirm Emergency Recall Directive' : 'Issue Emergency Medicine Recall Directive'}
              </h3>
              <button
                type="button"
                onClick={resetModal}
                className="text-slate-400 hover:text-navy-950 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
                {error}
              </div>
            )}

            {!confirmStep ? (
              <form onSubmit={handleOpenConfirm} className="space-y-4 text-xs font-semibold">
                {/* Searchable Medicine Selector */}
                <div className="space-y-2">
                  <label className="block text-navy-900 uppercase tracking-wider">
                    1. Search &amp; Select Medicine from Central Catalog ({medicines.length} available) *
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={medSearch}
                      onChange={(e) => setMedSearch(e.target.value)}
                      placeholder="Filter by generic name, brand name, or strength..."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-navy-950 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                  <select
                    value={medicineId}
                    onChange={(e) => setMedicineId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-navy-950 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                  >
                    <option value="">
                      Choose medicine ({filteredMedicines.length} matching)...
                    </option>
                    {filteredMedicines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.brand || 'Generic'} ({m.strength || m.category || 'Standard'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Actual Available Batches for Selected Medicine */}
                {medicineId && (
                  <div className="space-y-2">
                    <label className="block text-navy-900 uppercase tracking-wider">
                      2. Select Affected Batch *
                    </label>
                    {batchesLoading ? (
                      <div className="p-4 bg-slate-50 rounded-xl text-center text-slate-500">
                        Loading live batches for {selectedMedicine?.name}...
                      </div>
                    ) : batches.length === 0 ? (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px]">
                        No active pharmacy batches found for this medicine. You may still enter a batch number manually below.
                      </div>
                    ) : (
                      <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                        {batches.map((b) => {
                          const isSelected = batchNumber.trim().toUpperCase() === String(b.batch_number).toUpperCase();
                          return (
                            <button
                              key={b.id}
                              type="button"
                              disabled={b.has_active_recall}
                              onClick={() => setBatchNumber(b.batch_number)}
                              className={`w-full text-left p-3 flex items-center justify-between gap-3 transition-colors ${
                                b.has_active_recall
                                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                  : isSelected
                                  ? 'bg-rose-50 border-l-4 border-l-rose-600'
                                  : 'hover:bg-slate-50 cursor-pointer'
                              }`}
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-black text-navy-950">#{b.batch_number}</span>
                                  {b.has_active_recall && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                                      Already Recalled
                                    </span>
                                  )}
                                  {isSelected && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white flex items-center gap-1">
                                      <Check className="w-3 h-3" /> Selected
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500">
                                  {b.pharmacy_name} {b.pharmacy_city ? `(${b.pharmacy_city})` : ''}
                                </p>
                              </div>
                              <div className="text-right text-[11px] shrink-0">
                                <p className="font-bold text-navy-900">{b.quantity} units</p>
                                <p className="text-slate-500 flex items-center justify-end gap-1">
                                  <Calendar className="w-3 h-3" /> Exp: {b.expiry_date || 'N/A'}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <input
                      type="text"
                      placeholder="Selected batch number (or enter manually, e.g. BCH90214)"
                      value={batchNumber}
                      onChange={(e) => setBatchNumber(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-navy-950 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-navy-900 uppercase tracking-wider mb-1">
                    3. Severity Classification
                  </label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-navy-950 focus:outline-hidden"
                  >
                    <option value="Critical">Class I - Critical (Immediate Health Hazard)</option>
                    <option value="High">Class II - High (Defective / Quality Deviation)</option>
                    <option value="Moderate">Class III - Moderate (Label / Packaging Defect)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-navy-900 uppercase tracking-wider mb-1">
                    4. Regulatory Reason &amp; Supporting Details *
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Detail the defect, contamination findings, or manufacturer recall notice..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-navy-950 focus:outline-hidden"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={resetModal}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-50 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md cursor-pointer"
                  >
                    Review &amp; Confirm Recall
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-2 text-rose-950">
                  <p className="font-black text-sm text-rose-800">Please confirm this emergency recall directive:</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 block">Medicine</span>
                      <strong>
                        {selectedMedicine?.name} ({selectedMedicine?.strength || 'Standard'})
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Affected Batch</span>
                      <strong className="font-mono text-rose-700">#{batchNumber.trim()}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Affected Pharmacies</span>
                      <strong>{new Set(selectedBatchRows.map((b) => b.pharmacy_id)).size} pharmacy store(s)</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Units to Quarantine</span>
                      <strong>{selectedBatchRows.reduce((s, b) => s + (b.quantity || 0), 0)} units</strong>
                    </div>
                  </div>
                  <p className="text-[11px] text-rose-800 pt-1">
                    <strong>Note:</strong> Only batch <strong>#{batchNumber.trim()}</strong> will be blocked from customer search and pharmacy dispensing. Other unrelated batches of {selectedMedicine?.name} will remain available.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setConfirmStep(false)}
                    disabled={submitting}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                  >
                    Back to Edit
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRecall}
                    disabled={submitting}
                    className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Enforcing Recall...' : 'Confirm & Enforce Recall'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
