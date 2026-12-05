import React from 'react';
import { useTranslation } from 'react-i18next';

export const StatusBadge = ({ status, type = 'general', size = 'sm' }) => {
  const { t } = useTranslation();

  const sizeClasses = size === 'xs' 
    ? 'px-2 py-0.5 text-[10px] font-bold' 
    : size === 'lg'
    ? 'px-3.5 py-1.5 text-sm font-extrabold'
    : 'px-2.5 py-1 text-xs font-bold';

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';

  const val = String(status || '').toLowerCase();

  if (
    val === 'high' ||
    val === 'expired' ||
    val === 'rejected' ||
    val === 'critical' ||
    val === 'unavailable' ||
    val === 'suspended'
  ) {
    colorClasses = 'bg-rose-50 text-rose-700 border border-rose-200';
  } else if (
    val === 'medium' ||
    val === 'expiring_soon' ||
    val === 'pending' ||
    val === 'pending_verification' ||
    val === 'under_review' ||
    val === 'additional_docs_required' ||
    val === 'warning'
  ) {
    colorClasses = 'bg-amber-50 text-amber-800 border border-amber-200';
  } else if (
    val === 'low' ||
    val === 'ok' ||
    val === 'verified' ||
    val === 'approved' ||
    val === 'completed' ||
    val === 'active' ||
    val === 'confirmed'
  ) {
    colorClasses = 'bg-emerald-50 text-emerald-800 border border-emerald-200';
  } else if (
    val === 'recommended' ||
    val === 'sender_approved' ||
    val === 'receiver_approved' ||
    val === 'compliance_checked'
  ) {
    colorClasses = 'bg-blue-50 text-blue-800 border border-blue-200';
  }

  // Use translation if key exists, else fallback to formatted string
  const translationKey = `verificationStatus.${val}`;
  const translated = t(translationKey, { defaultValue: '' });

  const label = translated || String(status || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span className={`inline-flex items-center rounded-xl border ${sizeClasses} ${colorClasses} tracking-tight shadow-2xs`}>
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-80" />
      {label}
    </span>
  );
};
