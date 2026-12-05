import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Lock, Eye, FileText, CheckCircle2 } from 'lucide-react';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PublicFooter } from '../../components/PublicFooter';

export const PrivacyPolicy = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col selection:bg-emerald-500 selection:text-white">
      <PublicNavbar />

      <main className="flex-grow py-12 sm:py-20 bg-slate-50/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-3">
            <span className="px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wide">
              Data Protection & Privacy
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              PharmaPulse Privacy Policy
            </h1>
            <p className="text-xs text-slate-500">
              Last updated: November 2026 • Compliant with Indian Digital Personal Data Protection (DPDP) Act
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 space-y-8 text-xs sm:text-sm text-slate-600 leading-relaxed shadow-sm">
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-5 h-5 text-emerald-600" />
                1. Information We Collect
              </h2>
              <p>
                PharmaPulse collects only the minimal necessary data required to facilitate medicine discovery, inventory management, and regulatory compliance:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li><strong>Customer Data:</strong> Search queries, geographic location (if explicitly shared to find nearby pharmacies), and encrypted QR reservation references. Customer accounts do not require mandatory prescription uploads for public searches.</li>
                <li><strong>Pharmacy Owner Data:</strong> Registered business name, statutory Form 20/21 drug licence numbers, registered pharmacist registration details, physical address, and contact numbers.</li>
                <li><strong>Inventory Telemetry:</strong> Medicine names, batch numbers, quantities, expiry dates, purchase prices, and selling prices.</li>
                <li><strong>Administrative Data:</strong> Official government officer credentials, verification audit logs, and statewide recall notices.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Eye className="w-5 h-5 text-emerald-600" />
                2. How We Use Your Data
              </h2>
              <p>
                Data processed on PharmaPulse is strictly utilized to:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>Display live medicine availability to patients seeking urgent treatment.</li>
                <li>Verify the statutory legitimacy of chemist stores before unlocking stock management.</li>
                <li>Power predictive AI models that forecast regional shortage risks without exposing personally identifiable patient information.</li>
                <li>Maintain tamper-evident audit trails mandated under the Drugs and Cosmetics Act.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                3. Data Security & Storage
              </h2>
              <p>
                All data transmissions are protected using TLS 1.3 encryption. Passwords and sensitive verification documents are cryptographically hashed and stored on secure servers with restricted role-based access controls.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                4. Third-Party Sharing
              </h2>
              <p>
                We do not sell, rent, or monetize personal information. Data is only shared with authorized State Drug Control authorities for regulatory verification or when required by statutory judicial process.
              </p>
            </section>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};
