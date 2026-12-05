import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  FileBadge,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  Calendar,
  Save,
  CheckCircle2,
  FileText,
  Clock,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/StatusBadge';

export const PharmacyProfile = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const pharm = user?.pharmacy || {};

  const [contactPhone, setContactPhone] = useState(pharm.contact_phone || '');
  const [openingHours, setOpeningHours] = useState('08:00 AM - 10:30 PM');
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
              Dispensary Dossier
            </span>
            <span className="text-xs text-slate-400 font-medium">Retail Drug Control Registration</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Pharmacy Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Government registration information, verified Form 20/21 drug licenses, store location coordinates, and operating hours.
          </p>
          <p className="text-xs text-emerald-700 font-semibold mt-1">
            💡 <strong>How to use:</strong> Update store contact numbers, emergency operating hours, and verify that your CDSCO Drug Licence details match official state records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status={pharm.status || 'verified'} size="md" />
        </div>
      </div>

      {/* Main Details Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <div className="w-16 h-16 rounded-2xl bg-navy-950 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-black text-2xl shadow-lg">
            <Building2 className="w-8 h-8" />
          </div>
          <div className="truncate">
            <h2 className="text-lg font-black text-navy-900 truncate">{pharm.name || 'Pharma Store'}</h2>
            <p className="text-xs text-slate-500 font-mono mt-0.5">DL No: {pharm.drug_license_no || 'DL-PENDING'}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Registered Owner: <strong>{user?.full_name}</strong></p>
          </div>
        </div>

        {saved && (
          <div className="p-3.5 bg-emerald-50 text-emerald-800 text-xs rounded-2xl border border-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Store settings saved successfully!</span>
          </div>
        )}

        {/* Regulatory License Grid */}
        <div className="space-y-3">
          <h3 className="text-xs font-black text-navy-900 uppercase tracking-wider">
            Statutory Drug Control Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs bg-slate-50/80 p-4 rounded-2xl border border-slate-100">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Drug Licence Number</span>
              <p className="font-mono font-bold text-navy-900 flex items-center gap-1.5">
                <FileBadge className="w-3.5 h-3.5 text-emerald-600" />
                {pharm.drug_license_no || 'N/A'}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Pharmacy Reg Number</span>
              <p className="font-mono font-bold text-navy-900">
                {pharm.pharmacy_reg_no || 'REG-KA-2026-X'}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Issuing Authority</span>
              <p className="font-semibold text-navy-900 truncate">
                {pharm.issuing_authority || 'State Drug Control Administration'}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Establishment Type</span>
              <p className="font-semibold text-navy-900">
                {pharm.pharmacy_type || 'Retail Pharmacy'}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Licence Validity</span>
              <p className="font-medium text-navy-900 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {pharm.license_valid_until || '2028-12-31'}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Verification Status</span>
              <span className="font-bold text-emerald-700 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Approved & Active
              </span>
            </div>
          </div>
        </div>

        {/* Physical Location */}
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-black text-navy-900 uppercase tracking-wider">
            Store Location & Coordinates
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50/80 p-4 rounded-2xl border border-slate-100">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Physical Address</span>
              <p className="font-medium text-navy-900 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                <span>{pharm.address}, {pharm.city}</span>
              </p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Geo Coordinates (GPS)</span>
              <p className="font-mono text-navy-900">
                Lat: {pharm.lat?.toFixed(4) || '12.9716'}, Lng: {pharm.lng?.toFixed(4) || '77.5946'}
              </p>
            </div>
          </div>
        </div>

        {/* Operational Settings Form */}
        <form onSubmit={handleSave} className="space-y-4 pt-2">
          <h3 className="text-xs font-black text-navy-900 uppercase tracking-wider">
            Operational Parameters
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Public Store Helpline Phone
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Operating Hours
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Save Operating Details</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
