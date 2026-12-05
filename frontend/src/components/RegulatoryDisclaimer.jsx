import React from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const RegulatoryDisclaimer = ({ compact = false }) => {
  const { t } = useTranslation();

  if (compact) {
    return (
      <div className="bg-emerald-50/70 border border-emerald-200/80 text-emerald-950 px-4 py-2.5 rounded-2xl text-xs flex items-center gap-2.5 shadow-2xs">
        <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
        <span className="leading-snug">
          <strong>PharmaPulse Statutory Notice:</strong> {t('statutoryNotice')} Expired inventory is strictly quarantined.
        </span>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-emerald-50 via-teal-50/50 to-blue-50 border-l-4 border-emerald-600 p-5 rounded-r-3xl text-xs text-slate-700 shadow-xs my-3">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1.5">
          <p className="font-extrabold text-navy-900 text-sm">
            Statutory Healthcare & Indian Drug Regulatory Compliance (CDSCO / State DCA)
          </p>
          <p className="leading-relaxed text-slate-600">
            <strong>PharmaPulse</strong> facilitates real-time availability tracking, machine learning shortage forecasting, and inter-pharmacy inventory coordination.
            It does not offer medical advice, medical diagnosis, or prescription substitutions.
            All prescription-only medicines (Schedule H/H1/X) require physical verification of a valid registered medical practitioner’s prescription upon counter pickup.
            Expired medicines are strictly quarantined from active inventory and cannot be dispensed.
          </p>
        </div>
      </div>
    </div>
  );
};
