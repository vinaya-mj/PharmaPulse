import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRightLeft,
  ShieldCheck,
  MapPin,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCw,
  Send,
  Check,
  Building2,
  Sparkles,
  ChevronRight,
  FileCheck
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const StockCoordination = () => {
  const { t } = useTranslation();
  const [recommendations, setRecommendations] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('recommendations');

  // Action states
  const [actionLoading, setActionLoading] = useState(null);
  const [complianceModalOpen, setComplianceModalOpen] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [complianceChecks, setComplianceChecks] = useState({
    license_valid: false,
    batch_integrity: false,
    cold_chain: false,
    transport_standards: false,
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [recRes, transRes] = await Promise.all([
        api.get('/transfers/recommendations'),
        api.get('/transfers/mine?role=all'),
      ]);
      setRecommendations(recRes.data || []);
      setTransfers(transRes.data || []);
    } catch (err) {
      console.error('Failed to load coordination data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateTransfer = async (rec) => {
    if (!window.confirm(`Initiate stock transfer offer of ${rec.suggested_quantity} units to ${rec.target_pharmacy?.name}?`)) return;
    try {
      await api.post('/transfers/create-request', {
        to_pharmacy_id: rec.target_pharmacy?.id,
        batch_id: rec.batch_id,
        quantity: rec.suggested_quantity,
      });
      alert('Transfer request created! Awaiting sender approval.');
      fetchData();
      setActiveTab('transfers');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to initiate transfer request');
    }
  };

  const handleAction = async (transferId, action) => {
    setActionLoading(transferId);
    try {
      await api.patch(`/transfers/${transferId}/action`, { action });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || `Failed to execute ${action}`);
    } finally {
      setActionLoading(null);
    }
  };

  const openComplianceModal = (transfer) => {
    setSelectedTransfer(transfer);
    setComplianceChecks({
      license_valid: false,
      batch_integrity: false,
      cold_chain: false,
      transport_standards: false,
    });
    setComplianceModalOpen(true);
  };

  const handleConfirmCompliance = async () => {
    if (!selectedTransfer) return;
    setActionLoading(selectedTransfer.id);
    try {
      await api.patch(`/transfers/${selectedTransfer.id}/action`, {
        action: 'compliance_confirm',
      });
      setComplianceModalOpen(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Compliance verification failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleExecute = async (transferId) => {
    if (!window.confirm('Execute physical stock transfer and deduct balance from sender store?')) return;
    setActionLoading(transferId);
    try {
      await api.post(`/transfers/${transferId}/execute`);
      alert('Stock transfer completed! Inventory ledger updated.');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Execution failed');
    } finally {
      setActionLoading(null);
    }
  };

  const allChecksPassed =
    complianceChecks.license_valid &&
    complianceChecks.batch_integrity &&
    complianceChecks.cold_chain &&
    complianceChecks.transport_standards;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold mb-3">
            <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-400" />
            Inter-Pharmacy Supply Rebalancing
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Stock Coordination
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1.5 max-w-xl">
            Redistribute surplus near-expiry stock from slow-moving locations to pharmacies experiencing critical patient stockouts, maintaining full CDSCO compliance.
          </p>
          <p className="text-xs text-emerald-300 font-semibold mt-1">
            💡 <strong>How to use:</strong> View system-generated rebalance recommendations, approve transfer offers, complete Form 20/21 compliance checks, and execute audited handovers.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-2 self-start md:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync Network</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('recommendations')}
          className={`py-3 px-5 text-xs font-black border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'recommendations'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-400 hover:text-navy-900'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>AI Transfer Opportunities ({recommendations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('transfers')}
          className={`py-3 px-5 text-xs font-black border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'transfers'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-400 hover:text-navy-900'
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          <span>Active Transfer Workflows ({transfers.length})</span>
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-200">
          <span className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-3" />
          <p className="text-sm font-bold text-navy-900">Querying peer pharmacy demand and stock surplus...</p>
        </div>
      ) : activeTab === 'recommendations' ? (
        /* Recommendations Tab */
        recommendations.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <p className="text-base font-bold text-navy-900">No surplus rebalancing needed right now</p>
            <p className="text-xs text-slate-500">All local peer stores report stable stock buffers.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs card-hover flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="font-black text-navy-900 text-base">{rec.medicine_name}</h3>
                    <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg font-bold">
                      Batch: {rec.batch_number}
                    </span>
                    <span className="bg-emerald-50 text-emerald-700 text-xs font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Surplus: {rec.suggested_quantity} u
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    <span>Target Recipient: <strong>{rec.target_pharmacy?.name}</strong></span>
                    <span>•</span>
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{rec.distance_km} km away</span>
                  </p>

                  <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-100">
                    <strong>AI Matching Reason:</strong> {rec.reason}
                  </div>
                </div>

                <button
                  onClick={() => handleCreateTransfer(rec)}
                  className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 self-start md:self-center"
                >
                  <Send className="w-4 h-4" />
                  <span>Initiate Transfer Request</span>
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Active Transfers Tab */
        transfers.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
            <ArrowRightLeft className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="text-base font-bold text-navy-900">No active network transfer requests</p>
            <p className="text-xs text-slate-500">Initiate a transfer from the recommendations tab.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {transfers.map((t) => {
              const isSender = t.role === 'sender';
              const isReceiver = t.role === 'receiver';

              return (
                <div
                  key={t.id}
                  className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs card-hover flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                >
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs font-bold text-slate-400">TRF-{t.id}</span>
                      <h3 className="font-black text-navy-900 text-base">
                        {t.medicine?.name} ({t.quantity} Units)
                      </h3>
                      <StatusBadge status={t.status} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                      <div className="p-3 bg-slate-50 rounded-2xl">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Sender Pharmacy</span>
                        <p className="font-bold text-navy-900 mt-0.5">{t.from_pharmacy?.name}</p>
                        <p className="text-slate-400 text-[11px]">{t.from_pharmacy?.city}</p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-2xl">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Receiver Pharmacy</span>
                        <p className="font-bold text-navy-900 mt-0.5">{t.to_pharmacy?.name}</p>
                        <p className="text-slate-400 text-[11px]">{t.to_pharmacy?.city} ({t.distance_km} km)</p>
                      </div>
                    </div>

                    {/* Progress Track Chips */}
                    <div className="flex items-center gap-2 flex-wrap text-[11px] font-bold text-slate-500 pt-1">
                      <span className={`px-2.5 py-1 rounded-lg ${t.status !== 'pending' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100'}`}>
                        1. Sender Authorized
                      </span>
                      <span>→</span>
                      <span className={`px-2.5 py-1 rounded-lg ${['receiver_approved', 'compliance_checked', 'completed'].includes(t.status) ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100'}`}>
                        2. Receiver Approved
                      </span>
                      <span>→</span>
                      <span className={`px-2.5 py-1 rounded-lg ${['compliance_checked', 'completed'].includes(t.status) ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100'}`}>
                        3. CDSCO Compliance Checked
                      </span>
                      <span>→</span>
                      <span className={`px-2.5 py-1 rounded-lg ${t.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100'}`}>
                        4. Dispatched & Received
                      </span>
                    </div>
                  </div>

                  {/* Contextual Action Button */}
                  <div className="flex items-center gap-2 self-end lg:self-center">
                    {/* Step 1: Sender approval */}
                    {t.status === 'pending' && isSender && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAction(t.id, 'sender_approve')}
                          disabled={actionLoading === t.id}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                        >
                          Approve Transfer
                        </button>
                        <button
                          onClick={() => handleAction(t.id, 'sender_reject')}
                          disabled={actionLoading === t.id}
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                        >
                          Decline
                        </button>
                      </div>
                    )}

                    {/* Step 2: Receiver approval */}
                    {t.status === 'sender_approved' && isReceiver && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAction(t.id, 'receiver_approve')}
                          disabled={actionLoading === t.id}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
                        >
                          Accept Stock Offer
                        </button>
                        <button
                          onClick={() => handleAction(t.id, 'receiver_reject')}
                          disabled={actionLoading === t.id}
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                        >
                          Decline
                        </button>
                      </div>
                    )}

                    {/* Step 3: Run Statutory Compliance Checklist */}
                    {t.status === 'receiver_approved' && (
                      <button
                        onClick={() => openComplianceModal(t)}
                        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Run Statutory Compliance</span>
                      </button>
                    )}

                    {/* Step 4: Execute final physical balance transfer */}
                    {t.status === 'compliance_checked' && (
                      <button
                        onClick={() => handleExecute(t.id)}
                        disabled={actionLoading === t.id}
                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
                      >
                        <Truck className="w-4 h-4" />
                        <span>Execute Balance Transfer</span>
                      </button>
                    )}

                    {t.status === 'completed' && (
                      <div className="px-3.5 py-2 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-1">
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>Transfer Completed</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Compliance Checklist Modal */}
      {complianceModalOpen && selectedTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-navy-900">CDSCO Statutory Compliance Audit</h3>
                <p className="text-xs text-slate-500">Transfer #TRF-{selectedTransfer.id}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 mt-4 leading-relaxed">
              Before transferring scheduled drugs between licensed pharmacies, confirm the following regulatory conditions as per CDSCO / State Drugs Control:
            </p>

            <div className="mt-4 space-y-3 text-xs font-semibold text-slate-800">
              <label className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={complianceChecks.license_valid}
                  onChange={(e) => setComplianceChecks({ ...complianceChecks, license_valid: e.target.checked })}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>Both pharmacies hold active, valid Form 20/21 Retail Drug Licenses</span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={complianceChecks.batch_integrity}
                  onChange={(e) => setComplianceChecks({ ...complianceChecks, batch_integrity: e.target.checked })}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>Batch packaging integrity verified and shelf-life exceeds minimum threshold (&gt;45 days)</span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={complianceChecks.cold_chain}
                  onChange={(e) => setComplianceChecks({ ...complianceChecks, cold_chain: e.target.checked })}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>Cold-chain storage standards (2-8°C) validated during transport if applicable</span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={complianceChecks.transport_standards}
                  onChange={(e) => setComplianceChecks({ ...complianceChecks, transport_standards: e.target.checked })}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span>Inter-store delivery challan and digital audit trail generated</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setComplianceModalOpen(false)}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!allChecksPassed || actionLoading === selectedTransfer.id}
                onClick={handleConfirmCompliance}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md disabled:opacity-50"
              >
                {actionLoading === selectedTransfer.id ? 'Authorizing...' : 'Authorize Statutory Transfer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
