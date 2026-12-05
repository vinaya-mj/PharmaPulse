import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CustomerChatbot } from './chat/CustomerChatbot';
import { PharmacyChatbot } from './chat/PharmacyChatbot';
import { AdminChatbot } from './chat/AdminChatbot';

/**
 * PanelChatbot Dispatcher
 * Strictly mounts and renders EXACTLY ONE dedicated AI Assistant per panel (Customer, Pharmacy, Admin).
 * Never displays multiple chatbots together.
 */
export const PanelChatbot = () => {
  const { role } = useAuth();
  const location = useLocation();
  const path = (location.pathname || '').toLowerCase();

  // 1. Admin Panel -> Admin AI Assistant
  if (path.startsWith('/admin') || ['admin', 'state_admin', 'STATE_ADMIN'].includes(role)) {
    return <AdminChatbot />;
  }

  // 2. Pharmacy Owner Panel -> Pharmacy AI Assistant (including predictions)
  if (
    path.startsWith('/pharmacy') ||
    path.startsWith('/prediction') ||
    path.includes('/forecast') ||
    path.includes('/shortages') ||
    path.includes('/expiry-reduction') ||
    path.includes('/expiry-risk') ||
    path.includes('/shortage-reports') ||
    path.includes('/expiry-reports') ||
    role === 'pharmacy_owner'
  ) {
    return <PharmacyChatbot />;
  }

  // 3. Customer Panel -> Customer AI Assistant
  return <CustomerChatbot />;
};
