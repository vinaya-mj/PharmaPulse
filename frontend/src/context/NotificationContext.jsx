import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from './AuthContext';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();

  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  // Derive active panel based on URL and role
  const activePanel = useMemo(() => {
    const path = (location.pathname || '').toLowerCase();
    if (
      path.startsWith('/prediction') ||
      path.includes('/forecast') ||
      path.includes('/shortages') ||
      path.includes('/expiry-reduction') ||
      path.includes('/expiry-risk') ||
      path.includes('/shortage-reports') ||
      path.includes('/expiry-reports')
    ) {
      return 'prediction';
    }
    if (path.startsWith('/admin')) {
      return 'admin';
    }
    if (path.startsWith('/pharmacy')) {
      return 'pharmacy';
    }
    if (path.startsWith('/customer') || path.startsWith('/search') || path.startsWith('/my-requests')) {
      return 'customer';
    }

    if (['admin', 'state_admin', 'STATE_ADMIN'].includes(role)) return 'admin';
    if (role === 'pharmacy_owner') return 'pharmacy';
    return 'customer';
  }, [location.pathname, role]);

  const fetchUnreadCount = useCallback(async (panel = activePanel) => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get(`/notifications/unread-count?panel=${panel}`);
      if (res.data && typeof res.data.unread_count !== 'undefined') {
        setUnreadCount(Number(res.data.unread_count) || 0);
      }
    } catch {
      // ignore network errors silently during polling
    }
  }, [isAuthenticated, activePanel]);

  const fetchNotifications = useCallback(async (panel = activePanel) => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await api.get(`/notifications?panel=${panel}&limit=35`);
      setNotifications(Array.isArray(res.data) ? res.data : []);
      fetchUnreadCount(panel);
    } catch (err) {
      console.error('Failed to fetch panel notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, activePanel, fetchUnreadCount]);

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n && n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.post(`/notifications/read-all?panel=${activePanel}`);
      setNotifications((prev) => prev.map((n) => (n ? { ...n, is_read: true } : n)));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all read:', err);
    }
  };

  useEffect(() => {
    let interval = null;
    if (isAuthenticated) {
      fetchNotifications(activePanel);
      interval = setInterval(() => {
        fetchUnreadCount(activePanel);
      }, 30000); // 30s stable polling
    } else {
      setUnreadCount(0);
      setNotifications([]);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isAuthenticated, activePanel]);

  return (
    <NotificationContext.Provider
      value={{
        activePanel,
        unreadCount,
        notifications,
        loading,
        fetchNotifications,
        fetchUnreadCount,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
