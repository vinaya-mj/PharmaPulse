import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  History,
  ClipboardList,
  CheckCircle2,
  Clock,
  XCircle,
  Package,
  Building2,
  Calendar,
  Search,
  RefreshCw,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const RequestHistory = () => {
  const { t } = useTranslation();
  const [requests, setRequests] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customer/requests');
      setRequests(res.data || []);
    } catch (err) {
      console.error('Failed to load request history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleCancelRequest = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this medicine request?')) return;
    try {
      await api.delete(`/customer/requests/${id}`);
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to cancel request');
    }
  };

  const filteredRequests = requests.filter((r) => {
    if (filterStatus === 'all') return true;
    return r.status === filterStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-200">
              Audit & Order Ledger
            </span>
            <span className="text-xs text-slate-400 font-medium">Customer Requisitions</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            {t('menu.requestHistory', 'Medicine Request History')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Complete track record of medicine reservations, pharmacy dispensary fulfillments, and order statuses.
          </p>
        </div>

        <button
          onClick={fetchRequests}
          disabled={loading}
          className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl transition-all self-start sm:self-auto flex items-center gap-2 text-xs font-bold"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Ledger</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-3xl p-3 border border-slate-200 shadow-xs flex items-center gap-2 overflow-x-auto">
        {[
          { key: 'all', label: 'All Requests' },
          { key: 'pending', label: 'Pending Hold' },
          { key: 'fulfilled', label: 'Fulfilled & Dispensed' },
          { key: 'cancelled', label: 'Cancelled' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterStatus(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              filterStatus === tab.key
                ? 'bg-navy-950 text-white shadow-md'
                : 'text-slate-500 hover:text-navy-900 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Requests Timeline Cards */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Retrieving your requisitions...</p>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
          <ClipboardList className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-navy-900">No requests found</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You haven't placed any medicine reservations matching this status filter.
          </p>
          <Link
            to="/search"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition-all mt-2"
          >
            <span>Search & Reserve Medicine</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs card-hover flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="font-black text-navy-900 text-base">{req.medicine_name}</h3>
                  <StatusBadge status={req.status} size="sm" />
                  <span className="text-xs font-bold text-slate-400">
                    ID: #{req.id}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Quantity</span>
                    <p className="font-bold text-navy-900">{req.requested_quantity} units</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Pharmacy Store</span>
                    <p className="font-semibold text-navy-900 truncate">{req.pharmacy_name || 'Participating Store'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Date Requested</span>
                    <p className="font-medium text-navy-900 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {req.created_at ? new Date(req.created_at).toLocaleDateString() : 'Recent'}
                    </p>
                  </div>
                </div>

                {req.notes && (
                  <p className="text-xs text-slate-500 italic bg-white p-2.5 rounded-xl border border-slate-100">
                    <strong>Note:</strong> {req.notes}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 self-end md:self-center">
                {req.status === 'pending' && (
                  <button
                    onClick={() => handleCancelRequest(req.id)}
                    className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Cancel Request</span>
                  </button>
                )}
                {req.status === 'fulfilled' && (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Dispensed by Pharmacy</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
