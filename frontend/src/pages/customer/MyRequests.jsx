import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Building2,
  Phone,
  Package,
  ArrowRight,
  QrCode
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { QRCodeModal } from '../../components/QRCodeModal';

export const MyRequests = () => {
  const { t } = useTranslation();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedReservationForQR, setSelectedReservationForQR] = useState(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/requests/mine');
      setRequests(res.data);
    } catch (err) {
      console.error('Failed to load requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this medicine reservation?')) return;
    setActionLoading(id);
    try {
      await api.post(`/requests/${id}/cancel`);
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to cancel reservation');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            My Medicine Reservation Requests
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track real-time responses from pharmacies holding stock for your pickup.
          </p>
        </div>
        <button
          onClick={fetchRequests}
          disabled={loading}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Requests List */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Loading your requests...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
          <ClipboardList className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-navy-900">No active reservation requests</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            When you find in-stock medicines at nearby pharmacies, click "Reserve Stock" to hold them for counter pickup.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs card-hover flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <h3 className="font-extrabold text-navy-900 text-base">
                    {req.medicine?.name} {req.medicine?.strength}
                  </h3>
                  <StatusBadge status={req.status} />
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="flex items-center gap-1 font-semibold text-navy-900">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    {req.pharmacy?.name}
                  </span>
                  {req.pharmacy?.contact_phone && (
                    <span className="flex items-center gap-1 text-slate-500">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {req.pharmacy.contact_phone}
                    </span>
                  )}
                  <span className="text-emerald-700 font-extrabold">
                    Hold: {req.quantity} Units
                  </span>
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(req.created_at).toLocaleDateString()} {new Date(req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {req.pharmacy_note && (
                  <div className="mt-2 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
                    <strong>Note from Pharmacy:</strong> {req.pharmacy_note}
                  </div>
                )}
              </div>

              {/* Status Action & QR Button */}
              <div className="flex items-center gap-2.5 self-end md:self-center flex-wrap">
                {/* View QR Code Button */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedReservationForQR(req);
                    setQrModalOpen(true);
                  }}
                  className="px-3.5 py-2 bg-navy-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>View Pickup QR</span>
                </button>

                {req.status === 'pending' && (
                  <button
                    onClick={() => handleCancel(req.id)}
                    disabled={actionLoading === req.id}
                    className="px-4 py-2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors disabled:opacity-50"
                  >
                    {actionLoading === req.id ? 'Cancelling...' : 'Cancel'}
                  </button>
                )}
                {req.status === 'confirmed' && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Confirmed</span>
                  </div>
                )}
                {req.status === 'collected' && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-2 rounded-xl border border-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Collected</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QR Pickup Modal */}
      <QRCodeModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        reservation={selectedReservationForQR}
      />
    </div>
  );
};
