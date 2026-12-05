import React, { useEffect, useState } from 'react';
import {
  LifeBuoy,
  Plus,
  Search,
  Paperclip,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MessageSquare,
  FileText,
  X,
  RefreshCw,
  Building2,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  TicketStatusBadge,
  TicketPriorityBadge,
  TicketConversation,
  ActivityTimeline,
  formatSupportDate,
} from '../../components/support/SupportShared';

const PHARMACY_CATEGORIES = [
  'Inventory & stock management issue',
  'Medicine batch or expiry issue',
  'OCR or invoice scanning problem',
  'Pharmacy verification & licence query',
  'Medicine recall issue',
  'AI prediction or forecast question',
  'Account or portal issue',
  'General support request',
];

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const STATUSES = ['All', 'New', 'In Progress', 'Waiting for User', 'Resolved', 'Closed'];

export const PharmacySupport = () => {
  const { user } = useAuth();
  const [enquiries, setEnquiries] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // New pharmacy support request form
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState(PHARMACY_CATEGORIES[0]);
  const [priority, setPriority] = useState('Medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchEnquiries = async () => {
    setLoadingList(true);
    try {
      const params = {};
      if (statusFilter !== 'All') params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      const res = await api.get('/support/my-enquiries', { params });
      setEnquiries(res.data?.enquiries || []);
    } catch {
      setEnquiries([]);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchEnquiries();
  }, [statusFilter]);

  const openTicketDetail = async (ticketId) => {
    setLoadingDetail(true);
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

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...picked].slice(0, 5));
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');

    if (subject.trim().length < 3) {
      setFormError('Please enter a subject (minimum 3 characters).');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Please provide detailed information about the issue (minimum 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('category', category);
      fd.append('priority', priority);
      fd.append('subject', subject.trim());
      fd.append('description', description.trim());
      files.forEach((f) => fd.append('files', f));

      const res = await api.post('/support/enquiries', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const created = res.data?.ticket;
      setSuccessMsg(res.data?.message || 'Support request submitted successfully.');
      setSubject('');
      setDescription('');
      setFiles([]);
      setPriority('Medium');
      setShowForm(false);
      await fetchEnquiries();
      if (created) {
        setSelectedTicket(created);
      }
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to submit support request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplySuccess = (updatedTicket) => {
    setSelectedTicket(updatedTicket);
    setEnquiries((prev) =>
      prev.map((item) => (item.ticket_id === updatedTicket.ticket_id ? { ...item, ...updatedTicket } : item))
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
            <LifeBuoy className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-navy-900">Pharmacy Help & Support</h1>
              {user?.pharmacy?.pharmacy_name && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <Building2 className="w-3.5 h-3.5" />
                  {user.pharmacy.pharmacy_name}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 mt-0.5">
              Report inventory, batch/expiry, OCR, recall, or pharmacy verification issues directly to State Admin.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((v) => !v);
            setFormError('');
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold shadow-xs transition-colors"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Close Form' : 'New Support Request'}
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button type="button" onClick={() => setSuccessMsg('')} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pharmacy Support Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5"
        >
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">Submit a Pharmacy Support Request</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Your pharmacy details are automatically attached so State Admin can assist you quickly.
            </p>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Issue Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              >
                {PHARMACY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Subject *
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Batch expiry update issue or Licence verification enquiry"
              maxLength={200}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Detailed Description *
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include relevant medicine names, batch numbers, invoice/OCR details, or recall reference..."
              maxLength={4000}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Supporting Documents / Invoices / Screenshots (Optional, up to 5 files, max 5 MB each)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
                <Paperclip className="w-4 h-4 text-emerald-600" />
                Upload Documents
                <input
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.csv,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <span className="text-xs text-slate-500">PNG, JPG, PDF, TXT, CSV, DOC/DOCX</span>
            </div>

            {files.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2.5">
                {files.map((f, idx) => (
                  <span
                    key={`${f.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                    <span className="truncate max-w-[160px]">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {submitting ? 'Submitting...' : 'Submit Support Request'}
            </button>
          </div>
        </form>
      )}

      {/* Requests List & Conversation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-navy-900">Previous Support Requests</h2>
            <button
              type="button"
              onClick={fetchEnquiries}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-navy-900"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loadingList ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchEnquiries()}
                placeholder="Search ticket ID or subject..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 bg-white"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? 'All Statuses' : st}
                </option>
              ))}
            </select>
          </div>

          {loadingList ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              Loading pharmacy requests...
            </div>
          ) : enquiries.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No support requests yet</p>
              <p className="text-xs text-slate-500">
                Click &ldquo;New Support Request&rdquo; to contact State Admin support.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {enquiries.map((item) => {
                const isSelected = selectedTicket?.ticket_id === item.ticket_id;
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
                      <span className="text-xs font-extrabold text-navy-900 bg-slate-100 px-2 py-0.5 rounded-md">
                        {item.ticket_id}
                      </span>
                      <TicketStatusBadge status={item.status} />
                    </div>
                    <p className="text-sm font-bold text-slate-900 line-clamp-1">{item.subject}</p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{item.category}</p>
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

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          {loadingDetail ? (
            <div className="py-16 flex flex-col items-center justify-center text-slate-500 text-sm gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              Loading conversation...
            </div>
          ) : !selectedTicket ? (
            <div className="py-16 text-center space-y-2">
              <LifeBuoy className="w-12 h-12 text-slate-300 mx-auto" />
              <p className="text-base font-bold text-slate-800">Select a support request</p>
              <p className="text-xs text-slate-500">
                View State Admin responses, attach additional documents, and track resolution status.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="border-b border-slate-200 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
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
                <p className="text-xs font-semibold text-indigo-700 mt-1">{selectedTicket.category}</p>
              </div>

              <TicketConversation
                ticket={selectedTicket}
                viewerRole="pharmacy_owner"
                onReplySuccess={handleReplySuccess}
              />

              <div className="pt-4 border-t border-slate-200">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                  Request Activity History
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
