import React, { useState, useEffect, useMemo } from 'react';
import {
  Database,
  Plus,
  Search,
  AlertCircle,
  Snowflake,
  X,
  RefreshCw,
  Edit3,
  ShieldCheck,
  Thermometer,
  Pill,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import api from '../../api/client';

const EMPTY_FORM = {
  name: '',
  generic_name: '',
  brand: '',
  composition: '',
  category: 'Analgesic',
  dosage_form: 'Tablet',
  strength: '',
  requires_prescription: true,
  cold_chain: false,
  transferable: true,
};

const CATEGORIES = [
  'Analgesic',
  'Antibiotic',
  'Antidiabetic',
  'Antihypertensive',
  'Antacid',
  'Antihistamine',
  'Antiviral',
  'Cardiovascular',
  'Gastrointestinal',
  'Respiratory',
  'General',
  'Other',
];

export const MedicineCatalog = () => {
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [rxFilter, setRxFilter] = useState('all'); // 'all' | 'rx' | 'otc'
  const [storageFilter, setStorageFilter] = useState('all'); // 'all' | 'cold' | 'ambient'
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  const fetchMedicines = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/medicines?limit=0');
      setMedicines(Array.isArray(res.data) ? res.data : res.data?.items || []);
    } catch (err) {
      console.error('Failed to load medicine catalog:', err);
      setError(err.response?.data?.detail || 'Failed to load Central Medicine Catalog.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  // Summary statistics computed from full catalog
  const stats = useMemo(() => {
    const total = medicines.length;
    const uniqueGenerics = new Set(
      medicines
        .map((m) => String(m.generic_name || m.name || '').trim().toLowerCase())
        .filter(Boolean)
    ).size;
    const rxCount = medicines.filter((m) => Boolean(m.requires_prescription)).length;
    const coldCount = medicines.filter((m) => Boolean(m.cold_chain)).length;
    return { total, uniqueGenerics, rxCount, coldCount };
  }, [medicines]);

  const availableCategories = useMemo(() => {
    const set = new Set(CATEGORIES);
    medicines.forEach((m) => {
      if (m.category) set.add(m.category);
    });
    return Array.from(set).sort();
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines.filter((m) => {
      if (q) {
        const hay = `${m.name || ''} ${m.generic_name || ''} ${m.brand || ''} ${m.composition || ''} ${m.strength || ''} ${m.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categoryFilter !== 'all' && String(m.category || '').toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }
      if (rxFilter === 'rx' && !m.requires_prescription) return false;
      if (rxFilter === 'otc' && m.requires_prescription) return false;
      if (storageFilter === 'cold' && !m.cold_chain) return false;
      if (storageFilter === 'ambient' && m.cold_chain) return false;
      return true;
    });
  }, [medicines, search, categoryFilter, rxFilter, storageFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, rxFilter, storageFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMedicines.length / pageSize));
  const paginatedMedicines = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredMedicines.slice(start, start + pageSize);
  }, [filteredMedicines, page]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (med) => {
    setEditingId(med.id);
    setForm({
      name: med.name || '',
      generic_name: med.generic_name || med.name || '',
      brand: med.brand || '',
      composition: med.composition || '',
      category: med.category || 'General',
      dosage_form: med.dosage_form || 'Tablet',
      strength: med.strength || '',
      requires_prescription: Boolean(med.requires_prescription),
      cold_chain: Boolean(med.cold_chain),
      transferable: med.transferable !== false,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveMedicine = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    const payload = {
      ...form,
      name: form.name.trim(),
      generic_name: (form.generic_name || form.name).trim(),
      brand: (form.brand || form.name).trim(),
      composition: form.composition.trim(),
      strength: (form.strength || 'Standard').trim(),
    };

    try {
      if (editingId) {
        await api.put(`/medicines/${editingId}`, payload);
      } else {
        await api.post('/medicines', payload);
      }
      setModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await fetchMedicines();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to save medicine entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Central Medicine Catalog &amp; Formularies
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Standardized pharmaceutical molecules, Schedule H classifications, and cold-chain attributes synced across Pharmacy and Recall workflows.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={fetchMedicines}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
            title="Refresh catalog"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Molecule to Catalog</span>
          </button>
        </div>
      </div>

      {/* Summary Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-navy-950/5 text-navy-900 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Medicines</p>
            <p className="text-xl font-black text-navy-950">{stats.total}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Generic Molecules</p>
            <p className="text-xl font-black text-navy-950">{stats.uniqueGenerics}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Rx Required</p>
            <p className="text-xl font-black text-navy-950">{stats.rxCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Snowflake className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Cold-Chain</p>
            <p className="text-xl font-black text-navy-950">{stats.coldCount}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by generic name, brand, strength, or active ingredient..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="all">All Categories</option>
          {availableCategories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={rxFilter}
            onChange={(e) => setRxFilter(e.target.value)}
            className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Rx / OTC</option>
            <option value="rx">Schedule H (Rx)</option>
            <option value="otc">OTC / Non-Rx</option>
          </select>

          <select
            value={storageFilter}
            onChange={(e) => setStorageFilter(e.target.value)}
            className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Storage</option>
            <option value="cold">Cold Chain</option>
            <option value="ambient">Ambient</option>
          </select>
        </div>
      </div>

      {/* Catalog Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase">
              <tr>
                <th className="py-3.5 px-5">Generic Medicine Name</th>
                <th className="py-3.5 px-4">Brand Name</th>
                <th className="py-3.5 px-4">Strength</th>
                <th className="py-3.5 px-4">Active Ingredients</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Regulatory Classification</th>
                <th className="py-3.5 px-4">Storage Requirements</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <span className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-2" />
                    <p>Loading catalog items...</p>
                  </td>
                </tr>
              ) : paginatedMedicines.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    No medicines match the current search or filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedMedicines.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-navy-900 text-sm">{m.generic_name || m.name}</p>
                      {m.generic_name && m.generic_name !== m.name && (
                        <p className="text-[11px] text-slate-500">Catalog: {m.name}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      {m.brand || 'Generic'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-navy-900">
                      {m.strength || 'Standard'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs">{m.composition}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                        {m.category || 'General'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {m.requires_prescription ? (
                          <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-extrabold px-2 py-0.5 rounded-md">
                            Schedule H (Rx)
                          </span>
                        ) : (
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold px-2 py-0.5 rounded-md">
                            OTC / Non-Rx
                          </span>
                        )}
                        <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-md">
                          {m.transferable !== false ? 'Transferable' : 'Non-Transferable'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {m.cold_chain ? (
                        <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold px-2.5 py-1 rounded-md">
                          <Snowflake className="w-3 h-3" />
                          Cold Chain (2–8°C)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 text-[10px] font-bold px-2.5 py-1 rounded-md">
                          <Thermometer className="w-3 h-3" />
                          Ambient (15–25°C)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(m)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-lg font-bold transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && filteredMedicines.length > 0 && (
          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <p className="text-slate-500 font-medium">
              Showing <strong>{(page - 1) * pageSize + 1}</strong>–
              <strong>{Math.min(page * pageSize, filteredMedicines.length)}</strong> of{' '}
              <strong>{filteredMedicines.length}</strong> medicines
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <span className="font-bold text-navy-900 px-2">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-black text-navy-900">
                {editingId ? 'Edit Catalog Medicine' : 'Add Molecule to Central Catalog'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveMedicine} className="mt-4 space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-navy-900 uppercase mb-1">Catalog Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    placeholder="e.g. Paracetamol"
                  />
                </div>
                <div>
                  <label className="block text-navy-900 uppercase mb-1">Generic Molecule Name *</label>
                  <input
                    type="text"
                    required
                    value={form.generic_name}
                    onChange={(e) => setForm({ ...form, generic_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    placeholder="e.g. Paracetamol"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-navy-900 uppercase mb-1">Brand Name</label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    placeholder="e.g. Dolo-650"
                  />
                </div>
                <div>
                  <label className="block text-navy-900 uppercase mb-1">Strength *</label>
                  <input
                    type="text"
                    required
                    value={form.strength}
                    onChange={(e) => setForm({ ...form, strength: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    placeholder="e.g. 650mg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-navy-900 uppercase mb-1">Active Ingredients (Composition) *</label>
                <input
                  type="text"
                  required
                  value={form.composition}
                  onChange={(e) => setForm({ ...form, composition: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  placeholder="Paracetamol IP 650 mg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-navy-900 uppercase mb-1">Therapeutic Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-navy-900 uppercase mb-1">Dosage Form</label>
                  <select
                    value={form.dosage_form}
                    onChange={(e) => setForm({ ...form, dosage_form: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {['Tablet', 'Capsule', 'Syrup', 'Injection', 'Inhaler', 'Drops', 'Ointment', 'Powder', 'Solution'].map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.requires_prescription}
                    onChange={(e) => setForm({ ...form, requires_prescription: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span>Schedule H / Rx Prescription Required</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.cold_chain}
                    onChange={(e) => setForm({ ...form, cold_chain: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span>Cold Chain Storage Required (2°C – 8°C)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.transferable}
                    onChange={(e) => setForm({ ...form, transferable: e.target.checked })}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <span>Eligible for Inter-Pharmacy Coordination Transfers</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
