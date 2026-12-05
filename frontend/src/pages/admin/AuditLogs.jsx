import React, { useState, useEffect, useMemo } from 'react';
import {
  History,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  ShieldCheck,
  Package,
  Activity,
  LogIn,
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import api from '../../api/client';

const ACTION_LABELS = {
  login: 'Successful Sign-In',
  login_failed: 'Failed Sign-In Attempt',
  register_customer: 'Customer Account Registered',
  register_pharmacy: 'Pharmacy Application Submitted',
  password_reset: 'Password Reset Completed',
  change_password: 'Password Changed',
  update_profile: 'User Profile Updated',
  add_batch: 'Added Medicine Batch',
  create_batch: 'Added Medicine Batch',
  update_batch: 'Updated Stock Batch',
  record_sale: 'Recorded Medicine Sale',
  write_off_expired: 'Wrote Off Expired Stock',
  create_medicine: 'Added Medicine to Catalog',
  update_medicine: 'Updated Catalog Medicine',
  issue_medicine_recall: 'Issued Emergency Medicine Recall',
  verify_pharmacy: 'Updated Pharmacy Verification Status',
  resubmit_document: 'Resubmitted Pharmacy Licence Document',
  analyze_prescription: 'Analyzed Prescription Document (OCR)',
  upload_invoice: 'Uploaded Supplier Invoice (OCR)',
  confirm_invoice: 'Confirmed OCR Invoice into Inventory',
  create_request: 'Submitted Medicine Hold Request',
  cancel_request: 'Cancelled Medicine Hold Request',
  respond_request: 'Responded to Customer Request',
  reserve_qr: 'Created 48-Hour QR Pickup Hold',
  collect_qr: 'Dispensed QR Pickup Order',
  activate_user: 'Activated User Account',
  deactivate_user: 'Deactivated User Account',
  stock_reconciliation: 'Submitted Stock Reconciliation',
};

const formatActionLabel = (action) => {
  if (!action) return 'System Activity';
  const key = String(action).toLowerCase();
  if (ACTION_LABELS[key]) return ACTION_LABELS[key];
  return String(action)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatRoleLabel = (role) => {
  if (!role) return 'System';
  const r = String(role).toLowerCase();
  if (r === 'pharmacy_owner') return 'Pharmacy Owner';
  if (r === 'state_admin' || r === 'admin') return 'Administrator';
  if (r === 'customer') return 'Customer';
  return role.replace(/_/g, ' ');
};

const formatDetailKey = (k) =>
  String(k)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [activityFilter, setActivityFilter] = useState('all');
  const [panelFilter, setPanelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortDir, setSortDir] = useState('desc'); // 'desc' | 'asc'
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/audit-logs?limit=500');
      setLogs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
      setError(err.response?.data?.detail || 'Failed to load audit ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const stats = useMemo(() => {
    const total = logs.length;
    const logins = logs.filter((l) => String(l.action || '').toLowerCase() === 'login').length;
    const failedLogins = logs.filter((l) => String(l.action || '').toLowerCase() === 'login_failed').length;
    const inventoryMods = logs.filter((l) =>
      ['add_batch', 'create_batch', 'update_batch', 'record_sale', 'write_off_expired', 'confirm_invoice', 'stock_reconciliation'].includes(
        String(l.action || '').toLowerCase()
      )
    ).length;
    const adminActions = logs.filter((l) => l.panel === 'admin').length;
    return { total, logins, failedLogins, inventoryMods, adminActions };
  }, [logs]);

  const uniqueUsers = useMemo(() => {
    const map = new Map();
    logs.forEach((l) => {
      const label = l.user_name || (l.user_id ? `User #${l.user_id}` : 'Anonymous / Guest');
      const key = String(l.user_id ?? 'anon');
      if (!map.has(key)) map.set(key, label);
    });
    return Array.from(map.entries());
  }, [logs]);

  const uniqueActivities = useMemo(() => {
    const set = new Set();
    logs.forEach((l) => {
      if (l.action) set.add(l.action);
    });
    return Array.from(set).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = logs.filter((l) => {
      if (q) {
        const readableAction = formatActionLabel(l.action).toLowerCase();
        const hay = `${l.id} ${l.user_name || ''} ${l.user_email || ''} ${l.user_role || ''} ${l.action || ''} ${readableAction} ${l.entity || ''} ${l.entity_id || ''} ${JSON.stringify(l.details || '')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (userFilter !== 'all' && String(l.user_id ?? 'anon') !== userFilter) return false;
      if (activityFilter !== 'all' && l.action !== activityFilter) return false;
      if (panelFilter !== 'all' && l.panel !== panelFilter) return false;
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;

      if (dateFrom || dateTo) {
        const dStr = l.created_at ? String(l.created_at).slice(0, 10) : '';
        if (dateFrom && dStr < dateFrom) return false;
        if (dateTo && dStr > dateTo) return false;
      }
      return true;
    });

    list.sort((a, b) => (sortDir === 'desc' ? (b.id || 0) - (a.id || 0) : (a.id || 0) - (b.id || 0)));
    return list;
  }, [logs, search, userFilter, activityFilter, panelFilter, statusFilter, dateFrom, dateTo, sortDir]);

  useEffect(() => {
    setPage(1);
  }, [search, userFilter, activityFilter, panelFilter, statusFilter, dateFrom, dateTo, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const paginatedLogs = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, page]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            Statutory Healthcare &amp; System Audit Trail
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Immutable, append-only security ledger capturing authentication, inventory operations, and regulatory actions.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{sortDir === 'desc' ? 'Newest First' : 'Oldest First'}</span>
          </button>
          <button
            type="button"
            onClick={fetchLogs}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer"
            title="Refresh audit ledger"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-navy-950/5 text-navy-900 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">Total Activities</p>
            <p className="text-lg font-black text-navy-950">{stats.total}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <LogIn className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">Successful Logins</p>
            <p className="text-lg font-black text-navy-950">{stats.logins}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">Failed Logins</p>
            <p className="text-lg font-black text-navy-950">{stats.failedLogins}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">Inventory Changes</p>
            <p className="text-lg font-black text-navy-950">{stats.inventoryMods}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex items-center gap-3 col-span-2 md:col-span-1">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">Admin Actions</p>
            <p className="text-lg font-black text-navy-950">{stats.adminActions}</p>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by user, activity, record ID, or details..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900"
          >
            <option value="all">All Users</option>
            {uniqueUsers.map(([idKey, label]) => (
              <option key={idKey} value={idKey}>{label}</option>
            ))}
          </select>

          <select
            value={activityFilter}
            onChange={(e) => setActivityFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900"
          >
            <option value="all">All Activity Types</option>
            {uniqueActivities.map((act) => (
              <option key={act} value={act}>{formatActionLabel(act)}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <select
            value={panelFilter}
            onChange={(e) => setPanelFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900"
          >
            <option value="all">All Panels</option>
            <option value="customer">Customer Panel</option>
            <option value="pharmacy">Pharmacy Panel</option>
            <option value="admin">Admin Panel</option>
            <option value="system">System / Auth</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900"
          >
            <option value="all">All Statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Audit Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase">
              <tr>
                <th className="py-3.5 px-5">Log ID</th>
                <th className="py-3.5 px-4">Date and Time</th>
                <th className="py-3.5 px-4">User / Actor</th>
                <th className="py-3.5 px-4">User Role</th>
                <th className="py-3.5 px-4">Activity</th>
                <th className="py-3.5 px-4">Affected Record</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <span className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin inline-block mb-2" />
                    <p>Loading audit ledger...</p>
                  </td>
                </tr>
              ) : paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    No audit records match your current filters.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5 font-mono text-slate-500 font-bold">#{l.id}</td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {l.created_at ? new Date(l.created_at).toLocaleString() : 'N/A'}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-navy-900">{l.user_name || (l.user_id ? `User #${l.user_id}` : 'Guest')}</p>
                      {l.user_email && <p className="text-[11px] text-slate-500">{l.user_email}</p>}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[11px]">
                        {formatRoleLabel(l.user_role)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-navy-950">
                      {formatActionLabel(l.action)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 capitalize">
                      {l.entity ? `${String(l.entity).replace(/_/g, ' ')}${l.entity_id ? ` #${l.entity_id}` : ''}` : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      {l.status === 'failed' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <XCircle className="w-3 h-3" /> Failed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Success
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(l)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-navy-950 hover:text-white text-slate-700 rounded-lg font-bold transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && filteredLogs.length > 0 && (
          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <p className="text-slate-500 font-medium">
              Showing <strong>{(page - 1) * pageSize + 1}</strong>–
              <strong>{Math.min(page * pageSize, filteredLogs.length)}</strong> of{' '}
              <strong>{filteredLogs.length}</strong> records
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

      {/* View Details Modal (Readable Key-Value Format) */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-black text-navy-950">
                  Audit Event #{selectedLog.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div>
                <span className="text-slate-400 font-bold uppercase text-[10px] block">Activity</span>
                <span className="font-bold text-navy-950">{formatActionLabel(selectedLog.action)}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase text-[10px] block">Status</span>
                <span className={`font-bold ${selectedLog.status === 'failed' ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {selectedLog.status === 'failed' ? 'Failed' : 'Success'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase text-[10px] block">User / Actor</span>
                <span className="font-bold text-navy-900">{selectedLog.user_name}</span>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase text-[10px] block">Role &amp; Panel</span>
                <span className="font-semibold text-slate-700">
                  {formatRoleLabel(selectedLog.user_role)} ({selectedLog.panel})
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase text-[10px] block">Affected Record</span>
                <span className="font-semibold text-slate-700 capitalize">
                  {selectedLog.entity ? `${String(selectedLog.entity).replace(/_/g, ' ')}${selectedLog.entity_id ? ` #${selectedLog.entity_id}` : ''}` : 'None'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase text-[10px] block">Date &amp; Time</span>
                <span className="font-semibold text-slate-700">
                  {selectedLog.created_at ? new Date(selectedLog.created_at).toLocaleString() : 'N/A'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Event Details</h4>
              {selectedLog.details && typeof selectedLog.details === 'object' && Object.keys(selectedLog.details).length > 0 ? (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden text-xs">
                  {Object.entries(selectedLog.details).map(([k, v]) => (
                    <div key={k} className="px-4 py-2.5 flex items-center justify-between gap-4 bg-white">
                      <span className="font-bold text-slate-600">{formatDetailKey(k)}</span>
                      <span className="font-semibold text-navy-950 text-right break-all">
                        {typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  No additional payload details recorded for this event.
                </p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="px-5 py-2 bg-navy-950 hover:bg-navy-900 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
