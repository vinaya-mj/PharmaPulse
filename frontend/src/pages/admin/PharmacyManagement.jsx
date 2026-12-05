import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  Search,
  Filter,
  ShieldCheck,
  MapPin,
  Phone,
  FileBadge,
  RefreshCw,
  ExternalLink,
  Calendar,
  AlertCircle
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const PharmacyManagement = () => {
  const { t } = useTranslation();
  const [pharmacies, setPharmacies] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedPharmacy, setSelectedPharmacy] = useState(null);

  const fetchPharmacies = async () => {
    setLoading(true);
    try {
      const url = statusFilter ? `/admin/pharmacies?status=${statusFilter}` : '/admin/pharmacies';
      const res = await api.get(url);
      setPharmacies(res.data || []);
    } catch (err) {
      console.error('Failed to load pharmacies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacies();
  }, [statusFilter]);

  const filteredPharmacies = pharmacies.filter((p) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.drug_license_no?.toLowerCase().includes(q) ||
      p.city?.toLowerCase().includes(q) ||
      p.owner?.full_name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
              Dispensary Directory
            </span>
            <span className="text-xs text-slate-400 font-medium">Network Administration</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            {t('menu.pharmacyManagement', 'Pharmacy Network Management')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Audit and monitor all registered retail pharmacies across districts. Review license numbers, owner profiles, and compliance standings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/verification"
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verification Queue</span>
          </Link>
          <button
            onClick={fetchPharmacies}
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
              { key: '', label: 'All Pharmacies' },
              { key: 'approved', label: 'Approved & Active' },
              { key: 'pending_verification', label: 'Pending Verification' },
              { key: 'under_review', label: 'Under Review' },
              { key: 'rejected', label: 'Rejected' },
              { key: 'suspended', label: 'Suspended' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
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

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search store, DL No, owner..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Pharmacy Cards Grid */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Loading pharmacy network...</p>
        </div>
      ) : filteredPharmacies.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-navy-900">No pharmacies found</p>
          <p className="text-xs text-slate-500">No records match your filter criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPharmacies.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs card-hover flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="truncate">
                    <h3 className="font-black text-navy-900 text-base truncate">{p.name}</h3>
                    <p className="text-xs text-slate-500 font-mono">DL: {p.drug_license_no}</p>
                  </div>
                  <StatusBadge status={p.status} size="xs" />
                </div>

                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span>{p.city}{p.district ? `, ${p.district}` : ''}</span>
                  </p>
                  <p className="flex items-center gap-1.5 truncate">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span>Owner: <strong>{p.owner?.full_name || 'N/A'}</strong></span>
                  </p>
                  {p.contact_phone && (
                    <p className="flex items-center gap-1.5 truncate">
                      <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{p.contact_phone}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => setSelectedPharmacy(p)}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  View Details
                </button>

                <Link
                  to="/admin/verification"
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
                >
                  <span>Verification Hub</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Details Modal */}
      {selectedPharmacy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Dispensary Dossier
                </span>
                <h3 className="text-lg font-black text-navy-900">{selectedPharmacy.name}</h3>
                <p className="text-xs text-slate-500">{selectedPharmacy.pharmacy_type || 'Retail Pharmacy'}</p>
              </div>
              <StatusBadge status={selectedPharmacy.status} />
            </div>

            <div className="space-y-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Drug Licence No</span>
                  <strong className="font-mono text-navy-900">{selectedPharmacy.drug_license_no}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Pharmacy Reg No</span>
                  <strong className="font-mono text-navy-900">{selectedPharmacy.pharmacy_reg_no || 'N/A'}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Owner Contact</span>
                  <p className="text-navy-900">{selectedPharmacy.owner?.full_name} ({selectedPharmacy.owner?.email})</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Store Phone</span>
                  <p className="text-navy-900">{selectedPharmacy.contact_phone || 'N/A'}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Address</span>
                  <p className="text-navy-900">{selectedPharmacy.address}, {selectedPharmacy.city}, {selectedPharmacy.state} {selectedPharmacy.pincode}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedPharmacy(null)}
                className="px-5 py-2.5 bg-navy-950 text-white rounded-xl text-xs font-bold"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
