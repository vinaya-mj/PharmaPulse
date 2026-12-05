import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRightLeft,
  ShieldCheck,
  MapPin,
  Truck,
  RefreshCw,
  Building2,
  FileCheck
} from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

export const NetworkCoordination = () => {
  const { t } = useTranslation();
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAllTransfers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/transfers/admin/all');
      setTransfers(res.data);
    } catch (err) {
      console.error('Failed to load transfers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllTransfers();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Network Inter-Store Stock Transfers
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            System-wide oversight of inter-pharmacy inventory redistribution and regulatory compliance milestones.
          </p>
        </div>

        <button
          onClick={fetchAllTransfers}
          disabled={loading}
          className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase">
              <tr>
                <th className="py-3.5 px-5">Transfer #</th>
                <th className="py-3.5 px-4">Origin Pharmacy (Sender)</th>
                <th className="py-3.5 px-4">Destination (Receiver)</th>
                <th className="py-3.5 px-4">Medicine & Batch</th>
                <th className="py-3.5 px-4">Quantity</th>
                <th className="py-3.5 px-4">Distance</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5">Compliance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <span className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-2" />
                    <p>Loading network transfers...</p>
                  </td>
                </tr>
              ) : transfers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    No transfers initiated across the network yet.
                  </td>
                </tr>
              ) : (
                transfers.map((tr) => (
                  <tr key={tr.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-5 font-mono font-bold text-navy-900">
                      TRF-{tr.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{tr.from_pharmacy?.name}</p>
                      <p className="text-[10px] text-slate-400">{tr.from_pharmacy?.city}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{tr.to_pharmacy?.name}</p>
                      <p className="text-[10px] text-slate-400">{tr.to_pharmacy?.city}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{tr.medicine?.name}</p>
                      <p className="text-[10px] font-mono text-slate-400">Batch: {tr.batch_number}</p>
                    </td>
                    <td className="py-3.5 px-4 font-black text-navy-900">
                      {tr.quantity} units
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-600">
                      {tr.distance_km ? `${tr.distance_km} km` : 'Local'}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={tr.status} />
                    </td>
                    <td className="py-3.5 px-5">
                      {tr.compliance_confirmed ? (
                        <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1 w-fit">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          CDSCO Checked
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400">
                          Pending Audit
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
