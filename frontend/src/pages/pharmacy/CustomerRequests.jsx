import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ClipboardList,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Send,
  MessageSquare,
  Building2,
  Check,
  X,
  QrCode,
  ShieldCheck,
  Package,
  Receipt
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const PharmacyCustomerRequests = () => {
  const { t } = useTranslation();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [responseStatus, setResponseStatus] = useState('confirmed');
  const [pharmacyNote, setPharmacyNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // QR Code Scanner / Dispense Counter
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [verifyingQr, setVerifyingQr] = useState(false);
  const [verifiedReservation, setVerifiedReservation] = useState(null);
  const [dispensing, setDispensing] = useState(false);
  const [qrFeedback, setQrFeedback] = useState(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/requests/incoming');
      setRequests(res.data);
    } catch (err) {
      console.error('Failed to load incoming requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const openResponseModal = (req) => {
    setSelectedRequest(req);
    setResponseStatus(req.status === 'pending' ? 'confirmed' : req.status);
    setPharmacyNote(req.pharmacy_note || '');
    setModalOpen(true);
  };

  const handleSubmitResponse = async (e) => {
    e.preventDefault();
    if (!selectedRequest) return;
    setSubmitting(true);
    try {
      await api.patch(`/requests/${selectedRequest.id}`, {
        status: responseStatus,
        pharmacy_note: pharmacyNote,
      });
      setModalOpen(false);
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update request status');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyQr = async (e) => {
    if (e) e.preventDefault();
    const code = qrCodeInput.trim().toUpperCase();
    if (!code) return;

    setVerifyingQr(true);
    setQrFeedback(null);
    setVerifiedReservation(null);
    try {
      const res = await api.get(`/requests/verify-qr/${code}`);
      setVerifiedReservation(res.data?.reservation);
      setQrFeedback({
        type: 'success',
        message: `Reservation verified! Status: ${res.data?.reservation?.status?.toUpperCase()}`,
      });
    } catch (err) {
      setQrFeedback({
        type: 'error',
        message: err.response?.data?.detail || 'Invalid or unrecognized QR reservation code.',
      });
    } finally {
      setVerifyingQr(false);
    }
  };

  const handleDispenseQr = async () => {
    if (!verifiedReservation?.reservation_code) return;
    setDispensing(true);
    try {
      const res = await api.post(`/requests/collect-qr/${verifiedReservation.reservation_code}`);
      setQrFeedback({
        type: 'success',
        message: `Dispense complete! Batch stock decremented by ${verifiedReservation.quantity} units.`,
      });
      setVerifiedReservation((prev) => ({ ...prev, status: 'collected' }));
      fetchRequests();
    } catch (err) {
      setQrFeedback({
        type: 'error',
        message: err.response?.data?.detail || 'Failed to dispense reservation.',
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
              Counter Pickup & Patient Reservations
            </span>
            <span className="text-xs text-slate-400 font-medium">48-Hour Digital Holds</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Patient Requests & QR Pickup
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Review medicine hold requests from customers and fulfill counter pickups by verifying digital QR passes.
          </p>
          <p className="text-xs text-emerald-700 font-semibold mt-1">
            💡 <strong>How to use:</strong> When a customer arrives at your dispensary counter, enter or scan their 48-hour reservation code (e.g. PP-RES-XXXXX) below to verify and dispense stock.
          </p>
        </div>

        <button
          onClick={fetchRequests}
          disabled={loading}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Requests</span>
        </button>
      </div>

      {/* QR Code Pickup Verification & Dispense Tool */}
      <div className="bg-white border border-[#E5EAF0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(23,43,77,0.04)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#DDF5EE] text-[#087F8C] flex items-center justify-center border border-[#B5E8DD] shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[15px] text-[#172B4D]">Counter Pickup &amp; QR Reservation Scanner</h3>
              <p className="text-[12px] text-[#697586]">
                Scan patient QR pass or enter the reservation code (e.g. PP-RES-XXXXX) to dispense.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleVerifyQr} className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          <input
            type="text"
            placeholder="Enter Reservation Code (e.g. PP-RES-A1B2C3D4)..."
            value={qrCodeInput}
            onChange={(e) => setQrCodeInput(e.target.value)}
            className="flex-1 min-w-0 h-10 px-3.5 bg-[#F7F9FC] focus:bg-white border border-[#E5EAF0] rounded-lg text-[13px] font-mono font-semibold text-[#202938] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#087F8C]/20 focus:border-[#087F8C]"
          />
          <button
            type="submit"
            disabled={verifyingQr || !qrCodeInput.trim()}
            className="px-5 h-10 bg-[#087F8C] hover:bg-[#066671] text-white font-semibold text-[13px] rounded-lg transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {verifyingQr ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Verify Reservation</span>
              </>
            )}
          </button>
        </form>

        {/* Verification Alert / Details */}
        {qrFeedback && (
          <div
            className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 ${
              qrFeedback.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            }`}
          >
            {qrFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            )}
            <span>{qrFeedback.message}</span>
          </div>
        )}

        {verifiedReservation && (
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 text-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-300 block">Patient Order</span>
                <h4 className="font-black text-sm text-white">
                  {verifiedReservation.medicine_name} ({verifiedReservation.quantity} Units)
                </h4>
                <p className="text-[11px] text-slate-300">
                  Customer: {verifiedReservation.customer_name} • Code:{' '}
                  <strong className="font-mono text-emerald-300">{verifiedReservation.reservation_code}</strong>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-[10px] uppercase font-bold text-slate-300 block">Total Due at Counter</span>
                <span className="text-base font-black text-emerald-400">
                  ₹{Number(verifiedReservation.total_price || 0).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
              <div className="text-[11px] text-slate-300">
                Status: <strong className="uppercase text-white">{verifiedReservation.status}</strong> • Batch:{' '}
                <span className="font-mono">{verifiedReservation.batch_number || 'Earliest FEFO'}</span>
              </div>

              {verifiedReservation.status !== 'collected' && verifiedReservation.status !== 'cancelled' ? (
                <button
                  type="button"
                  onClick={handleDispenseQr}
                  disabled={dispensing}
                  className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{dispensing ? 'Dispensing...' : 'Confirm Dispense & Deduct Stock'}</span>
                </button>
              ) : (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Order completed
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Requests List */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Loading incoming inquiries...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
          <ClipboardList className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-navy-900">No incoming customer inquiries</p>
          <p className="text-xs text-slate-500">Patient reservation requests will appear here in real time.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs card-hover flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="font-extrabold text-navy-900 text-base">
                    {req.medicine?.name} {req.medicine?.strength}
                  </h3>
                  <StatusBadge status={req.status} />
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="text-emerald-700 font-extrabold">
                    Requested Hold: {req.quantity} Units
                  </span>
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(req.created_at).toLocaleString()}
                  </span>
                </div>

                {req.pharmacy_note && (
                  <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-700 border border-slate-100">
                    <strong>Your Response Note:</strong> {req.pharmacy_note}
                  </div>
                )}
              </div>

              <button
                onClick={() => openResponseModal(req)}
                className="px-5 py-2.5 bg-navy-900 hover:bg-navy-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 self-start md:self-center"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Update Status</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Response Modal */}
      {modalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100">
            <h3 className="text-base font-black text-navy-900">Respond to Medicine Inquiry</h3>
            <p className="text-xs text-slate-500 mt-1">
              {selectedRequest.medicine?.name} ({selectedRequest.quantity} units)
            </p>

            <form onSubmit={handleSubmitResponse} className="mt-4 space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-navy-900 uppercase mb-1">Status Response</label>
                <select
                  value={responseStatus}
                  onChange={(e) => setResponseStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="confirmed">Confirmed (Stock Held for Customer)</option>
                  <option value="unavailable">Unavailable (Out of Stock / Sold Out)</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-navy-900 uppercase mb-1">Message to Patient</label>
                <textarea
                  rows={3}
                  value={pharmacyNote}
                  onChange={(e) => setPharmacyNote(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  placeholder="e.g. Please bring original valid doctor prescription upon pickup by 8 PM..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md"
                >
                  {submitting ? 'Updating...' : 'Save Response'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
