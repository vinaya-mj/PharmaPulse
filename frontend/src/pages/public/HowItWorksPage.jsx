import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  ShieldCheck,
  Brain,
  Search,
  CheckCircle2,
  QrCode,
  FileText,
  Clock,
  Layers,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PublicFooter } from '../../components/PublicFooter';

export const HowItWorksPage = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('customer');

  const panels = [
    {
      id: 'customer',
      title: 'Customer Panel',
      badge: 'For Citizens & Patients',
      icon: Users,
      color: 'blue',
      steps: [
        { num: '1', title: 'Open the Customer Panel', desc: 'Browse medicines on any device without mandatory registration or upfront app installation.' },
        { num: '2', title: 'Search for Required Medicines', desc: 'Type brand name, active chemical composition, or medical symptoms to search live local pharmacy databases.' },
        { num: '3', title: 'View Real-Time Availability & Pharmacies', desc: 'Inspect stocking pharmacies, live quantity in stock, selling price, store distance, and operating hours.' },
        { num: '4', title: 'Reserve Stock with 48-Hour QR Pass', desc: 'Generate a unique encrypted QR hold pass locking your required quantity for 48 hours for verified counter pickup.' }
      ],
      features: ['Generic alternative comparison (save up to 50%)', 'Automated restock notifications', 'Interactive distance maps']
    },
    {
      id: 'pharmacy',
      title: 'Pharmacy Owner Panel',
      badge: 'For Licensed Chemists',
      icon: Building2,
      color: 'emerald',
      steps: [
        { num: '1', title: 'Register as a Pharmacy Owner', desc: 'Create an account with your official chemist store details and business contact credentials.' },
        { num: '2', title: 'Upload Pharmacy Drug Licences', desc: 'Submit official state Form 20 or 21 licence certificates and registered pharmacist details.' },
        { num: '3', title: 'Wait for Administrator Verification', desc: 'The State Drug Administration reviews credentials. You can check application status anytime.' },
        { num: '4', title: 'Add Medicines & Batches', desc: 'Enter inventory manually or scan wholesaler invoices with automated OCR extraction.' },
        { num: '5', title: 'Manage Inventory, Expiry & Requests', desc: 'Automate FEFO queues, clear dead stock before expiration, and verify customer QR reservation passes.' }
      ],
      features: ['OCR Wholesaler Invoice Scanner', 'FEFO 30/60/90 Day Expiry Alerts', 'Inter-store Stock Coordination']
    },
    {
      id: 'admin',
      title: 'Admin Panel',
      badge: 'For State Regulators',
      icon: ShieldCheck,
      color: 'amber',
      steps: [
        { num: '1', title: 'Log In Through the Admin Panel', desc: 'Secure authentication restricted to authorized State Drug Control Department officials.' },
        { num: '2', title: 'Review Pharmacy Registration Requests', desc: 'Inspect newly submitted chemist store onboarding applications and background details.' },
        { num: '3', title: 'Verify Submitted Licences', desc: 'Examine high-resolution PDF/image Form 20/21 licences and verify registered pharmacist validity.' },
        { num: '4', title: 'Approve or Reject Applications', desc: 'Approve compliant pharmacies to unlock their dashboard or request corrected documents with notes.' },
        { num: '5', title: 'Monitor Platform Governance', desc: 'Oversee regional supply balances, enforce emergency statewide batch recalls, and audit system logs.' }
      ],
      features: ['Statewide Batch Quarantine & Recalls', 'Regional Shortage Risk Heatmap', 'Tamper-Evident Audit Trails']
    }
  ];

  const currentPanel = panels.find(p => p.id === activeTab) || panels[0];

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col selection:bg-emerald-500 selection:text-white">
      <PublicNavbar />

      <main className="flex-grow py-12 sm:py-20 bg-slate-50/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wide">
              {t('nav.howItWorks', 'How It Works')}
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              Three Specialized Panels, One Unified Platform
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Explore how PharmaPulse serves patients, pharmacy owners, and state drug regulators through purpose-built interfaces.
            </p>
          </div>

          {/* Interactive Panel Selector */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-3xl mx-auto">
            {panels.map((p) => {
              const Icon = p.icon;
              const isActive = activeTab === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setActiveTab(p.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-md'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{p.title}</span>
                </button>
              );
            })}
          </div>

          {/* Detailed Panel Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-8 animate-in fade-in duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <currentPanel.icon className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                    {currentPanel.badge}
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {currentPanel.title}
                  </h2>
                </div>
              </div>

              <Link
                to={`/login?panel=${currentPanel.id}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors shrink-0"
              >
                <span>Access {currentPanel.title}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Step-by-Step Flow */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Step-by-Step Operational Flow:
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentPanel.steps.map((step, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {step.num}
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 mb-1">{step.title}</h4>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Capabilities */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Key Built-in Capabilities:
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {currentPanel.features.map((feat, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{feat}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};
