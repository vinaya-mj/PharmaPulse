import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Users,
  Building2,
  Brain,
  ShieldCheck,
  ArrowRight,
  Play,
  Film,
  Sparkles,
  Search,
  CheckCircle2,
  TrendingUp,
  FileText,
  Lock,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { TutorialSection } from '../../components/TutorialSection';
import { TutorialModal } from '../../components/TutorialModal';

export const PanelHome = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [modalTab, setModalTab] = useState(null);

  const panels = [
    {
      id: 'customer',
      title: 'Customer Panel',
      badge: 'Public & Patients',
      badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: Users,
      iconBg: 'bg-blue-600',
      gradient: 'from-blue-600 to-indigo-700',
      accentBorder: 'hover:border-blue-500',
      description:
        'Search genuine medicines across verified pharmacies, check real-time stock levels, locate nearest chemist stores, and reserve essential medications.',
      features: [
        'Zero Drug Licence requirement',
        'Live distance & stock indicators',
        'Prescription hold & reservation requests',
      ],
      tutorialTab: 'customer',
    },
    {
      id: 'pharmacy',
      title: 'Pharmacy Panel',
      badge: 'Licensed Chemists & Stores',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: Building2,
      iconBg: 'bg-emerald-600',
      gradient: 'from-emerald-600 to-teal-700',
      accentBorder: 'hover:border-emerald-500',
      description:
        'Full pharmacy inventory management, FEFO batch tracking, automated POS sales recording, low-stock notifications, AI shortage forecasting, and peer stock transfer requests.',
      features: [
        'Form 20/21 Drug Licence verification',
        'FEFO batch expiry compliance',
        'AI demand & shortage predictions',
      ],
      tutorialTab: 'pharmacy',
    },
    {
      id: 'admin',
      title: 'Admin Panel',
      badge: 'State Drug Regulators & Admins',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: ShieldCheck,
      iconBg: 'bg-amber-600',
      gradient: 'from-amber-600 to-orange-700',
      accentBorder: 'hover:border-amber-500',
      description:
        'Statewide statutory verification of pharmacy drug licences (Form 20/21), user role governance, public health medicine catalog management, and audit inspection.',
      features: [
        'Statutory licence review & approval',
        'Statewide medicine supply monitoring',
        'Tamper-evident audit trail logging',
      ],
      tutorialTab: 'admin',
    },
  ];

  const handleContinue = (panelId) => {
    navigate(`/login?panel=${panelId}`);
  };

  const scrollToTutorials = (tabId) => {
    const el = document.getElementById('tutorial-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-slate-900 font-sans flex flex-col justify-between text-slate-100">
      {/* Top Navbar */}
      <header className="w-full border-b border-navy-800/80 bg-navy-950/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Logo size="md" showText={true} textClass="text-white" />
          
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => scrollToTutorials('customer')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition-all cursor-pointer shadow-xs"
            >
              <Film className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">How to Use</span>
              <span>Tutorials</span>
            </button>
            <LanguageSelector variant="dark" />
          </div>
        </div>
      </header>

      {/* Hero Header Area */}
      <section className="pt-12 pb-8 px-4 sm:px-6 lg:px-8 text-center max-w-4xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold tracking-wide shadow-xs">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>Universal Healthcare Logistics & AI Stockout Prevention</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
          Select Your <span className="text-emerald-400">PharmaPulse</span> Portal
        </h1>

        <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Choose your authorized workstation to continue. Customers, licensed pharmacies, and state administrators operate through dedicated, role-guarded panels.
        </p>
      </section>

      {/* 3 Dedicated Panel Cards Grid (Desktop: 3 columns equal width, Tablet: 2 cols + 1 centered, Mobile: 1 col) */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 mb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch justify-center">
          {panels.map((panel, idx) => {
            const Icon = panel.icon;
            const isLastOnTablet = idx === 2; // Centers 3rd card on 2-col tablet layout
            return (
              <div
                key={panel.id}
                className={`bg-white text-navy-950 rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-100 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-emerald-950/20 ${panel.accentBorder} group relative overflow-hidden h-full ${
                  isLastOnTablet ? 'md:col-span-2 lg:col-span-1 md:max-w-md md:mx-auto lg:max-w-none w-full' : 'w-full'
                }`}
              >
                {/* Decorative Top Accent Stripe */}
                <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${panel.gradient}`} />

                <div className="space-y-4 flex-1 flex flex-col">
                  {/* Panel Icon & Role Badge */}
                  <div className="flex items-center justify-between">
                    <div className={`w-14 h-14 rounded-2xl ${panel.iconBg} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0`}>
                      <Icon className="w-7 h-7" />
                    </div>
                    <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border ${panel.badgeColor}`}>
                      {panel.badge}
                    </span>
                  </div>

                  {/* Panel Title & Description */}
                  <div>
                    <h2 className="text-xl font-black text-navy-950 group-hover:text-emerald-700 transition-colors">
                      {panel.title}
                    </h2>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed min-h-[48px]">
                      {panel.description}
                    </p>
                  </div>

                  {/* Feature Bullets */}
                  <div className="pt-3 border-t border-slate-100 space-y-2 mt-auto">
                    {panel.features.map((feat) => (
                      <div key={feat} className="flex items-center gap-2 text-[11px] text-slate-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Actions: Continue Button & Tutorial Link */}
                <div className="mt-6 pt-4 border-t border-slate-100 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => handleContinue(panel.id)}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-navy-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all duration-200 shadow-md group-hover:shadow-emerald-600/30 cursor-pointer"
                  >
                    <span>Continue to {panel.title.replace(' Panel', '')}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalTab(panel.tutorialTab)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 text-[11px] font-bold text-slate-600 hover:text-emerald-700 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Play className="w-3 h-3 text-emerald-600" />
                    <span>Watch {panel.title.replace(' Panel', '')} Tutorial Video</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Embedded "How to Use PharmaPulse" Video Tutorial Section */}
      <section className="bg-slate-50 text-navy-950 py-12 border-t border-slate-200">
        <TutorialSection />
      </section>

      {/* Tutorial Popup Modal when clicked directly from a Card */}
      <TutorialModal
        isOpen={Boolean(modalTab)}
        onClose={() => setModalTab(null)}
        initialTab={modalTab || 'customer'}
      />

      {/* Platform Footer */}
      <footer className="w-full border-t border-navy-850 py-8 px-4 text-center text-xs text-slate-400 bg-navy-950">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" showText={true} textClass="text-slate-300" subtitle={false} />
          <p>© 2026 PharmaPulse Healthcare Network. Connected multi-role medicine logistics and AI forecasting.</p>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-400">
            <Link to="/login" className="hover:text-emerald-400 transition-colors">Sign In</Link>
            <span>•</span>
            <Link to="/register/customer" className="hover:text-emerald-400 transition-colors">Customer Register</Link>
            <span>•</span>
            <Link to="/register/pharmacy" className="hover:text-emerald-400 transition-colors">Pharmacy Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

