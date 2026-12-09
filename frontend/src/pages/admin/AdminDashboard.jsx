import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck,
  Building2,
  Users,
  Package,
  ArrowRightLeft,
  AlertOctagon,
  CheckCircle2,
  Clock,
  History,
  Database,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  Film
} from 'lucide-react';
import api from '../../api/client';
import { TutorialModal } from '../../components/TutorialModal';

export const AdminDashboard = () => {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const res = await api.get('/analytics/admin/dashboard');
        setStats(res.data);
      } catch (err) {
        console.error('Failed to load admin dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminStats();
  }, []);

  const { pharmacies, users, inventory, coordination, requests } = stats || {};

  return (
    <div className="space-y-6">
      {/* Clean Regulatory Administration Header */}
      <div className="bg-white border border-[#E5EAF0] rounded-2xl p-6 sm:p-7 shadow-[0_1px_2px_rgba(23,43,77,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#DDF5EE] text-[#066671] border border-[#B5E8DD] rounded-full text-[12px] font-semibold mb-2.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#087F8C]" />
            Central System Regulatory Administration
          </div>
          <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[#172B4D]">
            PharmaPulse System Administration
          </h1>
          <p className="text-[#697586] text-[14px] mt-1 max-w-xl leading-relaxed">
            Centralized network telemetry, state drug license verifications, medicine catalog governance, and statutory audit oversight.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTutorialOpen(true)}
            className="px-3.5 h-10 bg-[#F7F9FC] hover:bg-[#EDF9F8] text-[#172B4D] border border-[#E5EAF0] rounded-lg text-[13px] font-semibold transition-colors flex items-center gap-2 cursor-pointer"
            title="Watch Admin Tutorial"
          >
            <Film className="w-4 h-4 text-[#087F8C]" />
            <span>Watch Admin Tutorial</span>
          </button>
          <Link
            to="/admin/verification"
            className="px-4 h-10 bg-[#087F8C] hover:bg-[#066671] text-white rounded-lg text-[13px] font-semibold transition-colors shadow-xs flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Store Approvals ({pharmacies?.pending || 0})</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pharmacies */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs card-hover flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Licensed Pharmacies</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-black text-navy-900">
              {pharmacies?.verified || 0} Stores
            </p>
            <p className="text-xs text-amber-600 font-bold mt-0.5">
              {pharmacies?.pending || 0} Pending Verification
            </p>
          </div>
        </div>

        {/* Network Inventory */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs card-hover flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Network Inventory</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-black text-navy-900">
              {inventory?.active_units?.toLocaleString() || 0} Units
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Valuation: <strong className="text-emerald-700">₹{inventory?.active_valuation?.toLocaleString() || 0}</strong>
            </p>
          </div>
        </div>

        {/* Expired Stock Loss */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs card-hover flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Expired Loss Managed</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <AlertOctagon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-black text-rose-600">
              ₹{inventory?.expired_loss_value?.toLocaleString() || 0}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {inventory?.expired_batches || 0} Quarantined Batches
            </p>
          </div>
        </div>

        {/* Transfers */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs card-hover flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Stock Transfers</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-black text-navy-900">
              {coordination?.total_transfers || 0} Moves
            </p>
            <p className="text-xs text-emerald-700 font-bold mt-0.5">
              {coordination?.completed_transfers || 0} Successful Rebalances
            </p>
          </div>
        </div>
      </div>

      {/* Admin Quick Action Hub */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Link
          to="/admin/verification"
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs card-hover flex flex-col justify-between"
        >
          <div>
            <div className="p-3 bg-amber-50 text-amber-700 rounded-2xl w-fit mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-navy-900 text-base">Pharmacy Approvals Queue</h3>
            <p className="text-xs text-slate-500 mt-1">
              Verify Drug License numbers and approve pending retail chemist registrations.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-amber-700">
            <span>{pharmacies?.pending || 0} Awaiting Review</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </Link>

        <Link
          to="/admin/medicines"
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs card-hover flex flex-col justify-between"
        >
          <div>
            <div className="p-3 bg-blue-50 text-blue-700 rounded-2xl w-fit mb-3">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-navy-900 text-base">Global Medicine Catalog</h3>
            <p className="text-xs text-slate-500 mt-1">
              Maintain standardized drug names, active compositions, categories, and Schedule H flags.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-700">
            <span>Manage Formularies</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </Link>

        <Link
          to="/admin/audit-logs"
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs card-hover flex flex-col justify-between"
        >
          <div>
            <div className="p-3 bg-slate-100 text-slate-700 rounded-2xl w-fit mb-3">
              <History className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-navy-900 text-base">Statutory Audit Logs</h3>
            <p className="text-xs text-slate-500 mt-1">
              Review immutable audit trail of inventory adjustments, sales, transfers, and verifications.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700">
            <span>View Full Trail</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </Link>
      </div>

      <TutorialModal
        isOpen={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        initialTab="admin"
      />
    </div>
  );
};
