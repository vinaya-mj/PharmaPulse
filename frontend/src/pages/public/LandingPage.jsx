import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  Building2,
  ShieldCheck,
  ChevronDown,
  ArrowRight,
  CheckCircle2,
  Calendar,
  QrCode,
  FileText,
  Layers,
  Users,
  Bot,
  Globe2,
  TrendingUp,
  BellRing,
  PackageCheck,
  Clock,
  Activity,
} from 'lucide-react';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PublicFooter } from '../../components/PublicFooter';

export const LandingPage = () => {
  const { t } = useTranslation();
  const [activeTrack, setActiveTrack] = useState('customer');
  const [openFaq, setOpenFaq] = useState(0);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? -1 : index);
  };

  const faqs = [
    { q: t('landing.faq1Q'), a: t('landing.faq1A') },
    { q: t('landing.faq2Q'), a: t('landing.faq2A') },
    { q: t('landing.faq3Q'), a: t('landing.faq3A') },
    { q: t('landing.faq4Q'), a: t('landing.faq4A') },
    { q: t('landing.faq5Q'), a: t('landing.faq5A') },
    { q: t('landing.faq6Q'), a: t('landing.faq6A') },
    { q: t('landing.faq7Q'), a: t('landing.faq7A') },
    { q: t('landing.faq8Q'), a: t('landing.faq8A') },
    { q: t('landing.faq9Q'), a: t('landing.faq9A') },
    { q: t('landing.faq10Q'), a: t('landing.faq10A') },
  ];

  const features = [
    {
      icon: Search,
      title: t('landing.f1Title', 'Smart Medicine Search'),
      desc: t('landing.f1Desc', 'Search any medicine by generic composition, therapeutic category, or brand with instant typo-tolerance.'),
    },
    {
      icon: Building2,
      title: t('landing.f2Title', 'Pharmacy Inventory Management'),
      desc: t('landing.f2Desc', 'Complete inventory control with real-time stock levels, purchase prices, selling prices, and rack locations.'),
    },
    {
      icon: FileText,
      title: t('landing.f3Title', 'OCR-Based Medicine Entry'),
      desc: t('landing.f3Desc', 'Scan wholesaler invoices with AI optical character recognition to extract batch numbers, quantities, and expiries.'),
    },
    {
      icon: Calendar,
      title: t('landing.f4Title', 'Medicine Expiry Tracking'),
      desc: t('landing.f4Desc', 'Automated First-Expired, First-Out (FEFO) dispensing queues with color-coded 30, 60, and 90-day alert windows.'),
    },
    {
      icon: Layers,
      title: t('landing.f5Title', 'Inter-Store Stock Coordination'),
      desc: t('landing.f5Desc', 'Peer-to-peer inventory transfer requests between nearby verified pharmacies to rebalance local supplies.'),
    },
    {
      icon: ShieldCheck,
      title: t('landing.f6Title', 'Pharmacy Verification'),
      desc: t('landing.f6Desc', 'Rigorous Form 20/21 statutory licence validation ensuring only licensed chemists dispense medications.'),
    },
    {
      icon: QrCode,
      title: t('landing.f7Title', 'Customer Medicine Requests'),
      desc: t('landing.f7Desc', 'Hold prescription medicines with 48-hour secure QR passes or subscribe to automated restock alerts.'),
    },
    {
      icon: BellRing,
      title: t('landing.f8Title', 'Panel-Specific Notifications'),
      desc: t('landing.f8Desc', 'Strictly isolated notifications for each role with unread badges, timestamps, and direct page navigation.'),
    },
    {
      icon: Globe2,
      title: t('landing.f9Title', 'Multilingual Support'),
      desc: t('landing.f9Desc', 'Native language translation across English, Kannada, Hindi, Telugu, Tamil, and Malayalam.'),
    },
    {
      icon: Bot,
      title: t('landing.f10Title', 'Customer & Pharmacy Assistants'),
      desc: t('landing.f10Desc', 'Interactive conversational assistants tailored to help with medicine searches, stock verification, and orders.'),
    },
  ];

  const portalPreview = {
    customer: {
      badge: 'Customer Portal',
      title: 'Locate Verified Medicines & Reserve Pickup',
      desc: 'Search by generic or brand name, compare transparent prices across nearby licensed pharmacies, analyze prescriptions with OCR, and generate QR pickup holds.',
      ctaLabel: 'Open Customer Portal',
      ctaLink: '/login?panel=customer',
      points: [
        'Live non-expired stock availability & interactive pharmacy map',
        'Side-by-side generic alternative & price comparison',
        '48-hour QR reservation holds & restock notifications',
      ],
    },
    pharmacy: {
      badge: 'Pharmacy Owner Portal',
      title: 'Batch-Level Inventory, FEFO & Shortage Forecasting',
      desc: 'Manage medicine batches, digitize supplier invoices via OCR, prevent expiry waste with FEFO prioritization, and forecast 7/15/30-day demand.',
      ctaLabel: 'Open Pharmacy Portal',
      ctaLink: '/login?panel=pharmacy',
      points: [
        'FEFO expiry risk detection (30 / 60 / 90-day alert windows)',
        'AI demand forecasting & reorder point recommendations',
        'Inter-pharmacy surplus stock transfer coordination',
      ],
    },
    admin: {
      badge: 'State Drug Administration',
      title: 'Licence Verification, Recall Enforcement & Oversight',
      desc: 'Verify Form 20/21 pharmacy licences, manage the central medicine catalog, issue batch-specific recall directives, and audit system-wide compliance.',
      ctaLabel: 'Open Admin Console',
      ctaLink: '/login?panel=admin',
      points: [
        'Document verification workflow with full status history',
        'Batch-isolated emergency medicine recall directives',
        'Append-only statutory audit trail & regional supply analytics',
      ],
    },
  };

  const activePortal = portalPreview[activeTrack];

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#202938] flex flex-col">
      <PublicNavbar />

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="bg-white border-b border-[#E5EAF0] py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DDF5EE] text-[#066671] text-[12px] font-semibold border border-[#B5E8DD]">
                  <Activity className="w-3.5 h-3.5" />
                  <span>AI-Based Medicine Shortage Prediction & Expiry Waste Reduction</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold text-[#172B4D] leading-[1.15] tracking-tight">
                  {t('landing.heroTitle', 'Predict Medicine Shortages. Eliminate Expiry Waste.')}
                </h1>

                <p className="text-[15px] sm:text-[17px] text-[#697586] leading-relaxed max-w-2xl">
                  {t(
                    'landing.heroDesc',
                    'PharmaPulse connects patients, licensed pharmacies, and state drug regulators on one healthcare supply platform—combining live stock availability, FEFO batch tracking, and AI demand forecasting.'
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-[#087F8C] hover:bg-[#066671] text-white text-[14px] font-semibold shadow-xs transition-colors"
                  >
                    <span>{t('nav.getStarted', 'Get Started')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-white hover:bg-[#F7F9FC] text-[#172B4D] border border-[#E5EAF0] text-[14px] font-semibold transition-colors"
                  >
                    <span>{t('nav.login', 'Sign In')}</span>
                  </Link>
                  <Link
                    to="/how-it-works"
                    className="inline-flex items-center gap-1.5 px-4 h-11 text-[14px] font-semibold text-[#087F8C] hover:text-[#066671] transition-colors"
                  >
                    <span>{t('nav.howItWorks', 'How It Works')}</span>
                  </Link>
                </div>

                <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#697586]">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#087F8C]" />
                    Zero Expired Dispensing Policy
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#087F8C]" />
                    Form 20/21 Verified Pharmacies
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#087F8C]" />
                    Role-Isolated Portals
                  </span>
                </div>
              </div>

              {/* Interactive Role Portal Switcher Card */}
              <div className="lg:col-span-5">
                <div className="bg-[#F7F9FC] border border-[#E5EAF0] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
                  <div className="grid grid-cols-3 gap-1.5 bg-white p-1 rounded-xl border border-[#E5EAF0]">
                    {[
                      { id: 'customer', label: 'Customer', icon: Users },
                      { id: 'pharmacy', label: 'Pharmacy', icon: Building2 },
                      { id: 'admin', label: 'State Admin', icon: ShieldCheck },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTrack === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTrack(tab.id)}
                          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#172B4D] text-white'
                              : 'text-[#697586] hover:text-[#172B4D] hover:bg-[#F7F9FC]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="bg-white border border-[#E5EAF0] rounded-xl p-5 space-y-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DDF5EE] text-[#066671] border border-[#B5E8DD]">
                      {activePortal.badge}
                    </span>
                    <h2 className="text-[19px] font-bold text-[#172B4D] leading-snug">
                      {activePortal.title}
                    </h2>
                    <p className="text-[13px] text-[#697586] leading-relaxed">
                      {activePortal.desc}
                    </p>
                    <ul className="space-y-2 pt-1">
                      {activePortal.points.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2 text-[13px] text-[#202938]">
                          <CheckCircle2 className="w-4 h-4 text-[#087F8C] shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-2">
                      <Link
                        to={activePortal.ctaLink}
                        className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-[#087F8C] hover:bg-[#066671] text-white text-[13px] font-semibold transition-colors"
                      >
                        <span>{activePortal.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Pillars: Inventory, Expiry, Availability, Shortage Prediction */}
        <section className="py-16 border-b border-[#E5EAF0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#087F8C] mb-1">
                Core Capabilities
              </p>
              <h2 className="text-[24px] sm:text-[28px] font-bold text-[#172B4D]">
                Built for Real-World Pharmacy Operations & Public Access
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E5EAF0] rounded-xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#DDF5EE] text-[#087F8C] flex items-center justify-center">
                  <PackageCheck className="w-5 h-5" />
                </div>
                <h3 className="text-[18px] font-bold text-[#172B4D]">Medicine Inventory Management</h3>
                <p className="text-[14px] text-[#697586] leading-relaxed">
                  Track batch numbers, purchase costs, selling prices, stock reconciliations, and supplier purchase orders in one structured ledger—with OCR invoice scanning to speed up intake.
                </p>
              </div>

              <div className="bg-white border border-[#E5EAF0] rounded-xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#DDF5EE] text-[#087F8C] flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <h3 className="text-[18px] font-bold text-[#172B4D]">FEFO Expiry Tracking & Waste Reduction</h3>
                <p className="text-[14px] text-[#697586] leading-relaxed">
                  First-Expired, First-Out dispensing queues highlight batches approaching expiry at 30, 60, and 90 days, enabling timely stock transfers or quarantine before loss occurs.
                </p>
              </div>

              <div className="bg-white border border-[#E5EAF0] rounded-xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#DDF5EE] text-[#087F8C] flex items-center justify-center">
                  <Search className="w-5 h-5" />
                </div>
                <h3 className="text-[18px] font-bold text-[#172B4D]">Real-Time Medicine Availability</h3>
                <p className="text-[14px] text-[#697586] leading-relaxed">
                  Customers search verified pharmacies by generic or brand name, inspect distance and transparent pricing, compare generic alternatives, and place QR pickup holds.
                </p>
              </div>

              <div className="bg-white border border-[#E5EAF0] rounded-xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#DDF5EE] text-[#087F8C] flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <h3 className="text-[18px] font-bold text-[#172B4D]">AI Shortage Prediction</h3>
                <p className="text-[14px] text-[#697586] leading-relaxed">
                  Multi-horizon demand forecasting (7, 15, and 30 days) compares usable non-expired stock against sales velocity and replenishment lead times to flag stockout risks early.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Overview Grid */}
        <section id="features" className="bg-white border-b border-[#E5EAF0] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#087F8C] mb-1">
                Platform Modules
              </p>
              <h2 className="text-[24px] sm:text-[28px] font-bold text-[#172B4D]">
                Everything Needed Across Three Dedicated Portals
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {features.map((feat, i) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={i}
                    className="bg-[#F7F9FC] border border-[#E5EAF0] rounded-xl p-5 hover:border-[#087F8C]/40 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#DDF5EE] text-[#087F8C] flex items-center justify-center mb-3.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-[16px] font-bold text-[#172B4D] mb-1.5">{feat.title}</h3>
                    <p className="text-[13px] text-[#697586] leading-relaxed">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="py-16 border-b border-[#E5EAF0]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#087F8C] mb-1">
                Workflow
              </p>
              <h2 className="text-[24px] sm:text-[28px] font-bold text-[#172B4D]">
                How PharmaPulse Works
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: '01',
                  title: 'Register & Verify',
                  desc: 'Customers verify via email OTP; Pharmacies submit Form 20/21 licences for State Admin approval.',
                },
                {
                  step: '02',
                  title: 'Sync Batch Inventory',
                  desc: 'Pharmacies add medicine batches manually or via invoice OCR with exact expiry dates and stock counts.',
                },
                {
                  step: '03',
                  title: 'Predict & Rebalance',
                  desc: 'Forecasting models identify shortage risks and expiring stock so pharmacies reorder or transfer early.',
                },
                {
                  step: '04',
                  title: 'Locate & Dispense Safely',
                  desc: 'Customers find nearby verified stock, reserve via QR holds, and pharmacies dispense following FEFO.',
                },
              ].map((item) => (
                <div key={item.step} className="bg-white border border-[#E5EAF0] rounded-xl p-5 space-y-2.5">
                  <span className="inline-block text-[12px] font-bold text-[#087F8C] bg-[#DDF5EE] px-2.5 py-0.5 rounded-md">
                    Step {item.step}
                  </span>
                  <h3 className="text-[16px] font-bold text-[#172B4D]">{item.title}</h3>
                  <p className="text-[13px] text-[#697586] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section id="faqs" className="bg-white py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#087F8C] mb-1">
                Frequently Asked Questions
              </p>
              <h2 className="text-[24px] sm:text-[28px] font-bold text-[#172B4D]">
                Common Questions About PharmaPulse
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="border border-[#E5EAF0] rounded-xl bg-[#F7F9FC] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-white transition-colors cursor-pointer"
                    >
                      <span className="text-[14px] sm:text-[15px] font-semibold text-[#172B4D]">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#697586] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-[#087F8C]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 pt-1 text-[13px] sm:text-[14px] text-[#697586] leading-relaxed bg-white border-t border-[#E5EAF0]">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
