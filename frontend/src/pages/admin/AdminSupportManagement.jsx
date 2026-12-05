import React, { useEffect, useState } from 'react';
import {
  LifeBuoy,
  Search,
  RefreshCw,
  Loader2,
  User,
  Building2,
  Mail,
  Phone,
  ShieldCheck,
  Paperclip,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Inbox,
  AlertCircle,
} from 'lucide-react';
import api from '../../api/client';
import {
  TicketStatusBadge,
  TicketPriorityBadge,
  TicketConversation,
  ActivityTimeline,
  AttachmentButton,
  formatSupportDate,
} from '../../components/support/SupportShared';

const STATUSES = ['All', 'New', 'In Progress', 'Waiting for User', 'Resolved', 'Closed'];
const PRIORITIES = ['All', 'Low', 'Medium', 'High', 'Urgent'];
const EDITABLE_STATUSES = ['New', 'In Progress', 'Waiting for User', 'Resolved', 'Closed'];
const EDITABLE_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const AdminSupportManagement = () => {
  const [summary, setSummary] = useState({
    total: 0,
    new: 0,
    in_progress: 0,
    waiting_for_user: 0,
    resolved: 0,
    closed: 0,
  });
  const [enquiries, setEnquiries] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [updatingMeta, setUpdatingMeta] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [roleFilter, setRoleFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    api
      .get('/support/meta')
      .then((res) => {
        setCategories(res.data?.categories || []);
      })
      .catch(() => {});
  }, []);

  const fetchEnquiries = async () => {
    setLoadingList(true);
    setErrorMsg('');
    try {
      const params = {};
      if (roleFilter !== 'All') params.user_role = roleFilter;
      if (categoryFilter !== 'All') params.category = categoryFilter;
      if (priorityFilter !== 'All') params.priority = priorityFilter;
      if (statusFilter !== 'All') params.status = statusFilter;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await api.get('/support/admin/enquiries', { params });
      if (res.data?.summary) setSummary(res.data.summary);
      setEnquiries(res.data?.enquiries || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to load enquiries.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchEnquiries();
  }, [roleFilter, categoryFilter, priorityFilter, statusFilter, dateFrom, dateTo]);

  const openTicketDetail = async (ticketId) => {
    setLoadingDetail(true);
    setStatusFeedback('');
    try {
      const res = await api.get(`/support/enquiries/${ticketId}`);
      if (res.data?.ticket) {
        setSelectedTicket(res.data.ticket);
      }
    } catch {
      // keep existing
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleUpdateTicket = async (updates) => {
    if (!selectedTicket) return;
    setUpdatingMeta(true);
    setStatusFeedback('');
    try {
      const res = await api.patch(`/support/admin/enquiries/${selectedTicket.ticket_id}`, updates);
      if (res.data?.ticket) {
        setSelectedTicket(res.data.ticket);
        setStatusFeedback(res.data.message || 'Ticket updated.');
        await fetchEnquiries();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to update ticket.');
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleReplySuccess = async (updatedTicket) => {
    setSelectedTicket(updatedTicket);
    setStatusFeedback('Reply sent and user notified.');
    await fetchEnquiries();
  };

  const resetFilters = () => {
    setRoleFilter('All');
    setCategoryFilter('All');
    setPriorityFilter('All');
    setStatusFilter('All');
    setDateFrom('');
    setDateTo('');
    setSearchQuery('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-navy-900 flex items-center justify-center text-emerald-400 shrink-0">
            <LifeBuoy className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">Enquiry & Support Management</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Centralized inbox for Customer and Pharmacy Owner enquiries, replies, attachments, and ticket resolution.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchEnquiries}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`w-4 h-4 ${loadingList ? 'animate-spin' : ''}`} />
          Refresh Inbox
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Enquiries</p>
          <p className="text-2xl font-black text-navy-900 mt-1">{summary.total}</p>
        </div>
        <div className="bg-blue-50/60 border border-blue-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">New</p>
          <p className="text-2xl font-black text-blue-900 mt-1">{summary.new}</p>
        </div>
        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">In Progress</p>
          <p className="text-2xl font-black text-amber-900 mt-1">{summary.in_progress}</p>
        </div>
        <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Resolved</p>
          <p className="text-2xl font-black text-emerald-900 mt-1">{summary.resolved}</p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Closed</p>
          <p className="text-2xl font-black text-slate-800 mt-1">{summary.closed}</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Portal / Role</label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
            >
              <option value="All">All Portals</option>
              <option value="customer">Customer Enquiries</option>
              <option value="pharmacy_owner">Pharmacy Owner Enquiries</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
            >
              <option value="All">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p === 'All' ? 'All Priorities' : p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? 'All Statuses' : st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchEnquiries()}
              placeholder="Search by ticket ID (PP-1001), subject, submitter name, email, or pharmacy..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
          <button
            type="button"
            onClick={fetchEnquiries}
            className="px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-navy-800"
          >
            Search
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* Inbox Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left List */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-navy-900">
              Enquiry Inbox ({enquiries.length})
            </h2>
          </div>

          {loadingList ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              Loading enquiries...
            </div>
          ) : enquiries.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Inbox className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No matching enquiries</p>
              <p className="text-xs text-slate-500">Try adjusting your filters or search query.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
              {enquiries.map((item) => {
                const isSelected = selectedTicket?.ticket_id === item.ticket_id;
                const isPharmacy = item.user_role === 'pharmacy_owner';
                return (
                  <button
                    key={item.ticket_id}
                    type="button"
                    onClick={() => openTicketDetail(item.ticket_id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-navy-900 bg-slate-100 px-2 py-0.5 rounded-md">
                          {item.ticket_id}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isPharmacy
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-teal-50 text-teal-700 border border-teal-200'
                          }`}
                        >
                          {isPharmacy ? 'Pharmacy' : 'Customer'}
                        </span>
                      </div>
                      <TicketStatusBadge status={item.status} />
                    </div>

                    <p className="text-sm font-bold text-slate-900 line-clamp-1">{item.subject}</p>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">
                      {item.submitter_name}
                      {item.pharmacy_name ? ` · ${item.pharmacy_name}` : ''}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{item.category}</p>

                    <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
                      <TicketPriorityBadge priority={item.priority} />
                      <span>{formatSupportDate(item.updated_at || item.created_at)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          {loadingDetail ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              Loading enquiry details...
            </div>
          ) : !selectedTicket ? (
            <div className="py-16 text-center space-y-2">
              <LifeBuoy className="w-12 h-12 text-slate-300 mx-auto" />
              <p className="text-base font-bold text-slate-800">Select an enquiry from the inbox</p>
              <p className="text-xs text-slate-500">
                Review submitter info, inspect attachments, reply, request additional details, or update ticket status.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {statusFeedback && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  {statusFeedback}
                </div>
              )}

              {/* Ticket Header + Controls */}
              <div className="border-b border-slate-200 pb-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-white bg-navy-900 px-2.5 py-1 rounded-lg">
                      {selectedTicket.ticket_id}
                    </span>
                    <TicketStatusBadge status={selectedTicket.status} />
                    <TicketPriorityBadge priority={selectedTicket.priority} />
                  </div>
                  <span className="text-xs text-slate-500">
                    Submitted {formatSupportDate(selectedTicket.created_at)}
                  </span>
                </div>

                <h3 className="text-lg font-extrabold text-navy-900">{selectedTicket.subject}</h3>
                <p className="text-xs font-semibold text-emerald-700">{selectedTicket.category}</p>

                {/* Admin Actions Bar */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold uppercase text-slate-500">Status:</label>
                    <select
                      disabled={updatingMeta}
                      value={selectedTicket.status}
                      onChange={(e) => handleUpdateTicket({ status: e.target.value })}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white"
                    >
                      {EDITABLE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold uppercase text-slate-500">Priority:</label>
                    <select
                      disabled={updatingMeta}
                      value={selectedTicket.priority}
                      onChange={(e) => handleUpdateTicket({ priority: e.target.value })}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white"
                    >
                      {EDITABLE_PRIORITIES.map((pr) => (
                        <option key={pr} value={pr}>
                          {pr}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedTicket.status !== 'Closed' ? (
                    <button
                      type="button"
                      disabled={updatingMeta}
                      onClick={() => handleUpdateTicket({ status: 'Closed' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Close Ticket
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={updatingMeta}
                      onClick={() => handleUpdateTicket({ status: 'In Progress' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reopen Ticket
                    </button>
                  )}
                </div>
              </div>

              {/* Submitter Information */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Submitter Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-bold">{selectedTicket.submitter_name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold uppercase">
                      {selectedTicket.user_role === 'pharmacy_owner' ? 'Pharmacy Owner' : 'Customer'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{selectedTicket.submitter_email}</span>
                  </div>
                  {selectedTicket.submitter_phone && (
                    <div className="flex items-center gap-2 text-slate-700">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{selectedTicket.submitter_phone}</span>
                    </div>
                  )}
                  {selectedTicket.pharmacy_name && (
                    <div className="flex items-center gap-2 text-indigo-800 font-semibold">
                      <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>
                        {selectedTicket.pharmacy_name}
                        {selectedTicket.pharmacy_license ? ` (Lic: ${selectedTicket.pharmacy_license})` : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* All Ticket Attachments */}
              {selectedTicket.attachments && selectedTicket.attachments.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                    All Attachments ({selectedTicket.attachments.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedTicket.attachments.map((att) => (
                      <AttachmentButton key={att.id} attachment={att} />
                    ))}
                  </div>
                </div>
              )}

              {/* Conversation Thread */}
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                  Complete Conversation
                </h4>
                <TicketConversation
                  ticket={selectedTicket}
                  viewerRole="admin"
                  allowRequestInfo={true}
                  onReplySuccess={handleReplySuccess}
                />
              </div>

              {/* Activity History */}
              <div className="pt-4 border-t border-slate-200">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                  Complete Activity History
                </h4>
                <ActivityTimeline activities={selectedTicket.activity_history} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
