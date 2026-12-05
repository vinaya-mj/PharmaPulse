import React from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, AlertTriangle, ShieldCheck, Scale, CheckCircle2 } from 'lucide-react';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PublicFooter } from '../../components/PublicFooter';

export const TermsConditions = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col selection:bg-emerald-500 selection:text-white">
      <PublicNavbar />

      <main className="flex-grow py-12 sm:py-20 bg-slate-50/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-3">
            <span className="px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wide">
              Platform Terms of Use
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              PharmaPulse Terms & Conditions
            </h1>
            <p className="text-xs text-slate-500">
              Effective Date: November 2026 • Governing Healthcare Supply Chain Platform
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 space-y-8 text-xs sm:text-sm text-slate-600 leading-relaxed shadow-sm">
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                1. Statutory Healthcare & Prescription Disclaimer
              </h2>
              <p>
                PharmaPulse is a healthcare inventory and coordination software platform. It is <strong>not</strong> an online pharmacy, medical provider, or prescribing authority. All prescription medications (Schedule H / H1 / X) strictly require a valid physical or digital prescription issued by a registered medical practitioner at the time of physical counter dispensation.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                2. Pharmacy Owner Responsibilities
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>Pharmacies must maintain valid, unexpired statutory Form 20 and/or Form 21 retail drug licences issued by the appropriate State Licensing Authority.</li>
                <li>Pharmacists must ensure inventory quantities, batch numbers, and expiry dates entered into PharmaPulse accurately reflect physically stocked goods.</li>
                <li>Dispensation of any recalled batch is strictly prohibited under the Drugs and Cosmetics Rules.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Scale className="w-5 h-5 text-emerald-600" />
                3. QR Code Reservation Policy
              </h2>
              <p>
                Medicine hold reservations generated through the Customer Panel are valid for a maximum duration of <strong>48 hours</strong>. Pharmacies hold the right to release uncollected stock back into active inventory once the 48-hour reservation window lapses.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                4. AI Forecasting Disclaimer
              </h2>
              <p>
                Machine learning forecasts, shortage risk scores, and What-If simulations are statistical projections intended for decision-support. Pharmacies and administrators must verify critical procurement decisions using clinical and market discretion.
              </p>
            </section>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};
