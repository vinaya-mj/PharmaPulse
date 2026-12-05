import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Clock,
  X,
  AlertOctagon,
  PackageCheck,
  Truck,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  TrendingUp,
  FileCheck,
  CheckCircle2
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { useTranslation } from 'react-i18next';

export const NotificationDrawer = ({ isOpen, onClose }) => {
  const { activePanel, notifications, loading, markAsRead, markAllAsRead } = useNotifications();
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();
  const { t } = useTranslation();

  if (!isOpen) return null;

  const panelMetadata = {
    customer: {
      title: 'Customer Notifications',
      badge: 'Customer Panel',
      color: 'bg-blue-100 text-blue-800 border-blue-200',
      description: 'Medicine availability, QR reservations, and store updates',
    },
    pharmacy: {
      title: 'Pharmacy Operations Alerts',
      badge: 'Pharmacy Panel',
      color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      description: 'Low-stock warnings, customer QR pickups, and expiry alerts',
    },
    admin: {
      title: 'State Admin Verification Alerts',
      badge: 'Admin Panel',
      color: 'bg-navy-100 text-navy-800 border-navy-200',
      description: 'Licence verification, recall enforcement, and compliance',
    },
    prediction: {
      title: 'AI Prediction Reports',
      badge: 'AI Prediction Panel',
      color: 'bg-purple-100 text-purple-800 border-purple-200',
      description: 'Shortage predictions, seasonal demand spikes, and What-If analytics',
    },
  };

  const currentMeta = panelMetadata[activePanel] || panelMetadata.customer;

  const getCategoryIcon = (category) => {
    switch ((category || '').toLowerCase()) {
      case 'expiry':
      case 'expiry_risk':
      case 'dead_stock':
        return <Clock className="w-4 h-4 text-amber-600" />;
      case 'shortage':
      case 'low_stock':
        return <AlertOctagon className="w-4 h-4 text-rose-600" />;
      case 'recall':
        return <ShieldAlert className="w-4 h-4 text-red-600" />;
      case 'transfer':
        return <Truck className="w-4 h-4 text-indigo-600" />;
      case 'verification':
      case 'registration':
        return <FileCheck className="w-4 h-4 text-blue-600" />;
      case 'demand_forecast':
      case 'ai_report':
        return <TrendingUp className="w-4 h-4 text-purple-600" />;
      default:
        return <PackageCheck className="w-4 h-4 text-emerald-600" />;
    }
  };

  const handleNotificationClick = (item) => {
    if (!item.is_read) {
      markAsRead(item.id);
    }
    if (item.link_url) {
      navigate(item.link_url);
      onClose();
    }
  };

  const filteredNotifications = (notifications || []).filter((item) => {
    if (!item) return false;
    if (filter === 'unread') return !item.is_read;
    return true;
  });

  const unreadListCount = (notifications || []).filter((n) => n && !n.is_read).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy-950/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col border-l border-slate-100">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl shadow-2xs">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-extrabold text-navy-900 text-sm leading-tight">
                    {currentMeta.title}
                  </h3>
                </div>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${currentMeta.color} inline-block mt-0.5`}>
                  {currentMeta.badge}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {unreadListCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  title="Mark all notifications as read"
                  className="text-xs text-emerald-700 hover:text-emerald-900 font-bold flex items-center gap-1 px-2.5 py-1 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Mark read</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-navy-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-tight">
            {currentMeta.description}
          </p>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-slate-200/60">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filter === 'all'
                  ? 'bg-navy-900 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                filter === 'unread'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Unread
              {unreadListCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${filter === 'unread' ? 'bg-white text-emerald-700' : 'bg-emerald-100 text-emerald-800'}`}>
                  {unreadListCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40">
          {loading ? (
            <div className="flex justify-center items-center py-20 text-slate-400">
              <span className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="text-center py-20 space-y-3">
              <div className="w-14 h-14 bg-slate-100 text-slate-300 rounded-2xl flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7 text-emerald-500" />
              </div>
              <p className="text-sm font-bold text-navy-900">
                {filter === 'unread' ? 'No unread notifications' : 'No notifications in this panel'}
              </p>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Notifications received in this panel will appear here. Notifications are strictly separated between panels.
              </p>
            </div>
          ) : (
            filteredNotifications.map((item) => (
              <div
                key={item.id}
                onClick={() => handleNotificationClick(item)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer group ${
                  item.is_read
                    ? 'bg-white border-slate-200/90 text-slate-600 hover:border-slate-300 hover:shadow-xs'
                    : 'bg-emerald-50/50 border-emerald-200 text-navy-900 shadow-xs ring-1 ring-emerald-100 hover:border-emerald-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-white border border-slate-100 shadow-2xs mt-0.5 flex-shrink-0">
                    {getCategoryIcon(item.category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className={`text-xs font-bold leading-tight ${item.is_read ? 'text-slate-800' : 'text-navy-950 font-black'}`}>
                        {item.title}
                      </h4>
                      {!item.is_read && (
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 flex-shrink-0 animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {item.message}
                    </p>

                    <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-100">
                      <span className="flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {item.formatted_datetime || (item.created_at ? `${new Date(item.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })} ${new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Recent')}
                      </span>

                      {item.link_url && (
                        <span className="text-emerald-700 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                          View details <ArrowRight className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
