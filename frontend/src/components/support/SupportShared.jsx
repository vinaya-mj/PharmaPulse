import React, { useState } from 'react';
import {
  Paperclip,
  Send,
  Download,
  Clock,
  ShieldCheck,
  User,
  Building2,
  AlertCircle,
  Loader2,
  X,
  FileText,
  HelpCircle,
} from 'lucide-react';
import api from '../../api/client';

export const STATUS_COLORS = {
  New: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  'Waiting for User': 'bg-purple-50 text-purple-700 border-purple-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const PRIORITY_COLORS = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const TicketStatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
      STATUS_COLORS[status] || STATUS_COLORS.New
    }`}
  >
    {status || 'New'}
  </span>
);

export const TicketPriorityBadge = ({ priority }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
      PRIORITY_COLORS[priority] || PRIORITY_COLORS.Medium
    }`}
  >
    {priority || 'Medium'}
  </span>
);

export const formatSupportDate = (val) => {
  if (!val) return '';
  try {
    const iso = val.includes('T') ? val : val.replace(' ', 'T') + 'Z';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return val;
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return val;
  }
};

export const AttachmentButton = ({ attachment }) => {
  const [downloading, setDownloading] = useState(false);

  const handleOpen = async () => {
    if (!attachment?.download_url) return;
    setDownloading(true);
    try {
      // download_url starts with /api/..., while api client has baseURL '/api'
      const relUrl = attachment.download_url.replace(/^\/api/, '');
      const res = await api.get(relUrl, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.target = '_blank';
      link.download = attachment.filename || 'attachment';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
    } catch {
      // silent fallback
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleOpen}
      disabled={downloading}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
    >
      {downloading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
      ) : (
        <Download className="w-3.5 h-3.5 text-emerald-600" />
      )}
      <span className="truncate max-w-[180px]">{attachment.filename}</span>
    </button>
  );
};

export const TicketConversation = ({
  ticket,
  viewerRole,
  onReplySuccess,
  allowRequestInfo = false,
}) => {
  const [replyText, setReplyText] = useState('');
  const [files, setFiles] = useState([]);
  const [requestMoreInfo, setRequestMoreInfo] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  if (!ticket) return null;

  const isClosedForUser = ticket.status === 'Closed' && viewerRole !== 'admin';

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...picked].slice(0, 5));
    e.target.value = '';
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');
    if (replyText.trim().length < 2) {
      setError('Please enter a message before sending.');
      return;
    }

    setSending(true);
    try {
      const fd = new FormData();
      fd.append('message', replyText.trim());
      if (allowRequestInfo) {
        fd.append('request_more_info', requestMoreInfo ? 'true' : 'false');
      }
      files.forEach((f) => fd.append('files', f));

      const res = await api.post(`/support/enquiries/${ticket.ticket_id}/reply`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setReplyText('');
      setFiles([]);
      setRequestMoreInfo(false);
      if (onReplySuccess && res.data?.ticket) {
        onReplySuccess(res.data.ticket);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to send reply. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
        {(ticket.messages || []).map((msg) => {
          const isAdminMsg = msg.sender_role === 'state_admin' || msg.sender_role === 'admin';
          const isInfoReq = msg.message_type === 'info_request';
          return (
            <div
              key={msg.id}
              className={`rounded-2xl p-4 border ${
                isAdminMsg
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                      isAdminMsg
                        ? 'bg-emerald-600'
                        : msg.sender_role === 'pharmacy_owner'
                        ? 'bg-indigo-600'
                        : 'bg-navy-900'
                    }`}
                  >
                    {isAdminMsg ? (
                      <ShieldCheck className="w-4 h-4" />
                    ) : msg.sender_role === 'pharmacy_owner' ? (
                      <Building2 className="w-4 h-4" />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {msg.sender_name || (isAdminMsg ? 'State Admin' : 'User')}
                    </p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {isAdminMsg
                        ? 'State Admin Support'
                        : msg.sender_role === 'pharmacy_owner'
                        ? 'Pharmacy Owner'
                        : 'Customer'}
                    </p>
                  </div>
                  {isInfoReq && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                      <HelpCircle className="w-3 h-3" /> Additional Info Requested
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {formatSupportDate(msg.created_at)}
                </span>
              </div>

              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {msg.body}
              </p>

              {msg.attachments && msg.attachments.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap gap-2">
                  {msg.attachments.map((att) => (
                    <AttachmentButton key={att.id} attachment={att} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isClosedForUser ? (
        <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-600 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
          This ticket is closed. Please submit a new enquiry if you need further help.
        </div>
      ) : (
        <form onSubmit={handleSend} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <textarea
            rows={3}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={
              viewerRole === 'admin'
                ? 'Write a helpful response or request more details...'
                : 'Write your reply to State Admin...'
            }
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />

          {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {files.map((f, idx) => (
                <span
                  key={`${f.name}-${idx}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-700"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span className="truncate max-w-[140px]">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                <Paperclip className="w-3.5 h-3.5 text-slate-500" />
                Attach Files
                <input
                  type="file"
                  multiple
                  accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.csv,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {allowRequestInfo && (
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-purple-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requestMoreInfo}
                    onChange={(e) => setRequestMoreInfo(e.target.checked)}
                    className="rounded border-purple-300 text-purple-600 focus:ring-purple-500"
                  />
                  Request Additional Information (sets status to Waiting for User)
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-sm font-bold disabled:opacity-50 transition-colors"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {sending ? 'Sending...' : 'Send Reply'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export const ActivityTimeline = ({ activities = [] }) => {
  if (!activities.length) {
    return <p className="text-xs text-slate-500">No activity recorded yet.</p>;
  }
  return (
    <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
      {activities.map((act, idx) => (
        <div key={idx} className="flex items-start gap-2.5 text-xs">
          <span className="mt-1 w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-slate-800 font-medium">{act.details}</p>
            <p className="text-slate-400 text-[11px]">
              {act.actor_name || act.actor_role} · {formatSupportDate(act.created_at)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};
