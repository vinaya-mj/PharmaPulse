import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Sparkles,
  Search,
  Building2,
  Brain,
  ShieldCheck,
  ChevronDown,
  ArrowRight,
  CheckCircle2,
  Activity,
  Calendar,
  AlertTriangle,
  QrCode,
  FileText,
  Clock,
  Layers,
  HelpCircle,
  Users,
  Pill,
  BarChart3,
  Bot,
  Zap,
  Globe2,
  TrendingUp,
  MapPin,
  Lock,
  Boxes,
  BellRing
} from 'lucide-react';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PublicFooter } from '../../components/PublicFooter';

export const LandingPage = () => {
  const { t } = useTranslation();
  const [activeTrack, setActiveTrack] = useState('customer'); // customer, pharmacy, admin
  const [openFaq, setOpenFaq] = useState(0); // Q1 open by default

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? -1 : index);
  };

  const scrollToFeatures = (e) => {
    e.preventDefault();
    const el = document.getElementById('features');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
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
      color: 'emerald',
      title: t('landing.f1Title', 'Smart Medicine Search'),
      desc: t('landing.f1Desc', 'Search any medicine by generic composition, therapeutic category, or brand with instant typo-tolerance.'),
    },
    {
      icon: Building2,
      color: 'teal',
      title: t('landing.f2Title', 'Pharmacy Inventory Management'),
      desc: t('landing.f2Desc', 'Complete inventory control with real-time stock levels, purchase prices, selling prices, and rack locations.'),
    },
    {
      icon: FileText,
      color: 'blue',
      title: t('landing.f3Title', 'OCR-Based Medicine Entry'),
      desc: t('landing.f3Desc', 'Scan wholesaler invoices with AI optical character recognition to extract batch numbers, quantities, and expiries.'),
    },
    {
      icon: Calendar,
      color: 'amber',
      title: t('landing.f4Title', 'Medicine Expiry Tracking'),
      desc: t('landing.f4Desc', 'Automated First-Expired, First-Out (FEFO) dispensing queues with color-coded 30, 60, and 90-day alert windows.'),
    },
    {
      icon: Layers,
      color: 'teal',
      title: t('landing.f5Title', 'Inter-Store Stock Coordination'),
      desc: t('landing.f5Desc', 'Peer-to-peer inventory transfer requests between nearby verified pharmacies to rebalance local supplies.'),
    },
    {
      icon: ShieldCheck,
      color: 'green',
      title: t('landing.f6Title', 'Pharmacy Verification'),
      desc: t('landing.f6Desc', 'Rigorous Form 20/21 statutory licence validation ensuring only licensed chemists dispense medications.'),
    },
    {
      icon: QrCode,
      color: 'indigo',
      title: t('landing.f7Title', 'Customer Medicine Requests'),
      desc: t('landing.f7Desc', 'Hold prescription medicines with 48-hour secure QR passes or subscribe to automated restock alerts.'),
    },
    {
      icon: BellRing,
      color: 'rose',
      title: t('landing.f8Title', 'Panel-Specific Notifications'),
      desc: t('landing.f8Desc', 'Strictly isolated notifications for each role with unread badges, timestamps, and direct page navigation.'),
    },
    {
      icon: Globe2,
      color: 'cyan',
      title: t('landing.f9Title', 'Multilingual Support'),
      desc: t('landing.f9Desc', 'Native language translation across English, Kannada, Hindi, Telugu, Tamil, and Malayalam.'),
    },
    {
      icon: Bot,
      color: 'purple',
      title: t('landing.f10Title', 'Customer & Pharmacy Assistants'),
      desc: t('landing.f10Desc', 'Interactive conversational assistants tailored to help with medicine searches, stock verification, and orders.'),
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col selection:bg-emerald-500 selection:text-white">
      <PublicNavbar />

      <main className="flex-grow">
        {/* ===================================================================
            HERO SECTION
            White background with soft green & light blue accents
        =================================================================== */}
        <section className="relative overflow-hidden bg-gradient-to-b from-slate-50/80 via-white to-white py-16 sm:py-24 border-b border-slate-100">
          {/* Subtle background glow blobs */}
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none -z-10" />
          <div className="absolute top-1/3 left-10 w-96 h-96 bg-sky-100/40 rounded-full blur-3xl pointer-events-none -z-10" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              {/* Left Column: Heading, Subheading & CTAs */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-bold tracking-wide shadow-xs">
                  <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" />
                  <span>{t('landing.heroBadge', 'Verified Healthcare Supply & Inventory Network')}</span>
                </div>

                {/* Main Heading */}
                <h1 className="text-3xl sm:text-5xl xl:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
                  {t('landing.heroTitle', 'Smarter Medicine Management for a Healthier Tomorrow')}
                </h1>

                {/* Description */}
                <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
                  {t('landing.heroDesc', 'PharmaPulse helps customers find genuine medicines, pharmacies manage inventory and expiries, and administrators monitor availability across verified networks.')}
                </p>

                {/* CTAs */}
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                  <a
                    href="#features"
                    onClick={scrollToFeatures}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-all shadow-xs"
                  >
                    <span>{t('landing.exploreFeatures', 'Explore Features')}</span>
                    <ChevronDown className="w-4 h-4" />
                  </a>

                  <Link
                    to="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 rounded-xl shadow-lg shadow-emerald-600/20 hover:shadow-xl hover:shadow-emerald-600/30 transition-all duration-200"
                  >
                    <span>{t('landing.getStartedNow', 'Get Started')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                {/* Micro-Features Row */}
                <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-500 font-medium">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Live Stock Grounding</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>State Verified Chemists</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>48-Hour QR Holds</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Modern Healthcare Dashboard Visual */}
              <div className="lg:col-span-5 relative">
                <div className="relative mx-auto max-w-md lg:max-w-none rounded-3xl bg-white p-4 sm:p-6 shadow-2xl shadow-slate-200/80 border border-slate-100">
                  {/* Decorative Card Header */}
                  <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-3 h-3 rounded-full bg-rose-400" />
                      <div className="w-3 h-3 rounded-full bg-amber-400" />
                      <div className="w-3 h-3 rounded-full bg-emerald-400" />
                      <span className="text-[11px] font-bold text-slate-400 pl-2">
                        PharmaPulse Live Dashboard
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                      Live Network
                    </span>
                  </div>

                  {/* Visual Item 1: In-Stock Medicine Search Card */}
                  <div className="mt-4 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                          Rx
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">Paracetamol 650mg</p>
                          <p className="text-[10px] text-slate-500">Antipyretic • Dolo-650</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        120 Units In Stock
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-200/60">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" /> PulseCare Pharmacy (0.8 km)
                      </span>
                      <span className="font-extrabold text-slate-900">₹32.50</span>
                    </div>
                  </div>

                  {/* Visual Item 2: 48-Hour QR Medicine Hold Card */}
                  <div className="mt-3 p-3.5 rounded-2xl bg-gradient-to-br from-blue-50/90 to-indigo-50/60 border border-blue-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <QrCode className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-bold text-blue-950">
                          Prescription 48-Hour QR Hold
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-md">
                        Pass #QR-8492 Active
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-blue-900 pt-1 border-t border-blue-200/50">
                      <span>Amoxicillin 500mg (20 Caps)</span>
                      <span className="font-semibold text-blue-700">Expires in 36h</span>
                    </div>
                    <p className="text-[10px] text-blue-600 font-medium">
                      Reserved stock locked at verified chemist counter for patient pickup.
                    </p>
                  </div>

                  {/* Visual Item 3: FEFO Batch Expiry Tracker Card */}
                  <div className="mt-3 p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-amber-200/80 text-amber-900 flex items-center justify-center">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-amber-950">FEFO Expiry Queue</p>
                        <p className="text-[10px] text-amber-700">Batch #AMX-2024 expires in 42 days</p>
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded-md bg-amber-200 text-amber-900 text-[10px] font-bold">
                      Action Required
                    </span>
                  </div>

                  {/* Floating Metric Badge */}
                  <div className="absolute -bottom-5 -left-4 sm:-left-6 bg-white p-3 rounded-2xl shadow-xl border border-slate-100 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">Form 20/21 Verified</p>
                      <p className="text-[10px] text-slate-500">100% Genuine Chemists</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 3: ABOUT PHARMAPULSE
        =================================================================== */}
        <section id="about" className="py-16 sm:py-24 bg-white border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <span className="px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold tracking-wide uppercase border border-emerald-200">
                {t('landing.aboutBadge', 'About PharmaPulse')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                {t('landing.aboutTitle', 'Bridging the Critical Healthcare Supply Gap')}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                {t('landing.aboutSubtitle', 'Traditional medicine supply chains suffer from information silos, leading to unexpected local stockouts while nearby pharmacies hold excess expiring inventory.')}
              </p>
            </div>

            {/* 3 Core Impact Cards */}
            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {/* Card 1: The Problem */}
              <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 space-y-4 card-hover">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shadow-xs">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {t('landing.problemTitle', 'The Real-World Challenge')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t('landing.problemDesc', 'Patients often visit 3 to 5 chemist stores in emergencies to find vital medications. Simultaneously, pharmacies write off millions of rupees in expired stock each year due to lack of visibility.')}
                </p>
              </div>

              {/* Card 2: The Solution */}
              <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 space-y-4 card-hover">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {t('landing.solutionTitle', 'The PharmaPulse Innovation')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t('landing.solutionDesc', 'PharmaPulse creates an interconnected digital ecosystem. We connect patient demand, chemist inventories, and drug control administration into one unified platform.')}
                </p>
              </div>

              {/* Card 3: Network Availability */}
              <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 space-y-4 card-hover">
                <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shadow-xs">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {t('landing.howVisibilityHelpsTitle', 'Verified Network Availability')}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t('landing.howVisibilityHelpsDesc', 'Connects verified chemists, hospital pharmacies, and state drug authorities into an authenticated network to maintain reliable local medicine availability.')}
                </p>
              </div>
            </div>

            {/* Stakeholder Benefits Grid */}
            <div className="mt-16 pt-12 border-t border-slate-100">
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 text-center mb-8">
                {t('landing.benefitsHeading', 'Empowering Every Healthcare Stakeholder')}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5">
                  <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                    {t('landing.benefitCustomerTitle', 'For Customers & Patients')}
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t('landing.benefitCustomerDesc', 'Locate in-stock medicines instantly, find bioequivalent generic alternatives with up to 50% savings, and hold emergency medicines with 48-hour QR passes.')}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5">
                  <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                    {t('landing.benefitPharmacyTitle', 'For Pharmacy Owners')}
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t('landing.benefitPharmacyDesc', 'Automate FEFO expiry management, scan supplier invoices in seconds using OCR, eliminate dead stock, and coordinate stock transfers with nearby stores.')}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5">
                  <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                    {t('landing.benefitAdminTitle', 'For State Drug Administrators')}
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t('landing.benefitAdminDesc', 'Inspect Form 20/21 drug licences with ease, enforce instant statewide batch recalls, and monitor regional shortage heatmaps in real time.')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 4: HOW IT WORKS (3 Tracks: Customer, Pharmacy, Admin)
        =================================================================== */}
        <section id="how-it-works" className="py-16 sm:py-24 bg-slate-50/70 border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <span className="px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold tracking-wide uppercase">
                {t('landing.howItWorksBadge', 'Workflow Guide')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                {t('landing.howItWorksTitle', 'How PharmaPulse Works')}
              </h2>
              <p className="text-base text-slate-600">
                {t('landing.howItWorksSubtitle', 'Designed from the ground up for simplicity, compliance, and life-saving efficiency across three specialized portal tracks: Customers, Pharmacy Owners, and State Regulators.')}
              </p>
            </div>

            {/* Interactive Track Switcher Tabs */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2 max-w-2xl mx-auto">
              {[
                { id: 'customer', label: t('landing.trackCustomer', 'For Customers'), icon: Users },
                { id: 'pharmacy', label: t('landing.trackPharmacy', 'For Pharmacy Owners'), icon: Building2 },
                { id: 'admin', label: t('landing.trackAdmin', 'For Administrators'), icon: ShieldCheck },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTrack === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTrack(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-md'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Track Steps Rendering */}
            <div className="mt-10 max-w-5xl mx-auto">
              {activeTrack === 'customer' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-in fade-in duration-200">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs relative">
                    <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-extrabold text-xs flex items-center justify-center mb-4">
                      1
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mb-2">
                      {t('landing.stepC1Title', 'Open Customer Panel')}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {t('landing.stepC1Desc', 'Access the portal freely on any device without mandatory upfront registration.')}
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs relative">
                    <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-extrabold text-xs flex items-center justify-center mb-4">
                      2
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mb-2">
                      {t('landing.stepC2Title', 'Search for Medicines')}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {t('landing.stepC2Desc', 'Type brand name, generic composition, or symptoms to check live stock.')}
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs relative">
                    <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-extrabold text-xs flex items-center justify-center mb-4">
                      3
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mb-2">
                      {t('landing.stepC3Title', 'View Available Stores')}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {t('landing.stepC3Desc', 'Compare prices, store locations, opening hours, and stock levels in real time.')}
                    </p>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs relative">
                    <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-extrabold text-xs flex items-center justify-center mb-4">
                      4
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 mb-2">
                      {t('landing.stepC4Title', 'Check Stock & Request')}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {t('landing.stepC4Desc', 'Lock medicine for 48 hours using QR passes or request instant restock notifications.')}
                    </p>
                  </div>
                </div>
              )}

              {activeTrack === 'pharmacy' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 animate-in fade-in duration-200">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-xs flex items-center justify-center mb-3">
                      1
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepP1Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepP1Desc')}</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-xs flex items-center justify-center mb-3">
                      2
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepP2Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepP2Desc')}</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-xs flex items-center justify-center mb-3">
                      3
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepP3Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepP3Desc')}</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-xs flex items-center justify-center mb-3">
                      4
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepP4Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepP4Desc')}</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-xs flex items-center justify-center mb-3">
                      5
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepP5Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepP5Desc')}</p>
                  </div>
                </div>
              )}

              {activeTrack === 'admin' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 animate-in fade-in duration-200">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 font-extrabold text-xs flex items-center justify-center mb-3">
                      1
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepA1Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepA1Desc')}</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 font-extrabold text-xs flex items-center justify-center mb-3">
                      2
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepA2Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepA2Desc')}</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 font-extrabold text-xs flex items-center justify-center mb-3">
                      3
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepA3Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepA3Desc')}</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 font-extrabold text-xs flex items-center justify-center mb-3">
                      4
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepA4Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepA4Desc')}</p>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 font-extrabold text-xs flex items-center justify-center mb-3">
                      5
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mb-1.5">{t('landing.stepA5Title')}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{t('landing.stepA5Desc')}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 5: KEY FEATURES (10 Core Features)
        =================================================================== */}
        <section id="features" className="py-16 sm:py-24 bg-white border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <span className="px-3.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold tracking-wide uppercase border border-emerald-200">
                {t('landing.featuresBadge', 'Platform Capabilities')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                {t('landing.featuresTitle', 'Everything You Need for Resilient Medicine Supply')}
              </h2>
              <p className="text-base text-slate-600">
                {t('landing.featuresSubtitle', 'Built with modern clinical precision and enterprise-grade reliability.')}
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
              {features.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 hover:bg-white hover:border-emerald-300 card-hover flex flex-col justify-between transition-all"
                  >
                    <div>
                      <div className="w-11 h-11 rounded-2xl border border-slate-200/80 bg-white text-emerald-600 flex items-center justify-center mb-4 shadow-xs">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mb-2">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 6: FAQS (10 Expandable Accordion Cards)
        =================================================================== */}
        <section id="faqs" className="py-16 sm:py-24 bg-slate-50/70 border-b border-slate-100">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
              <span className="px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold tracking-wide uppercase">
                {t('landing.faqsBadge', 'Questions & Answers')}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                {t('landing.faqsTitle', 'Frequently Asked Questions')}
              </h2>
              <p className="text-base text-slate-600">
                {t('landing.faqsSubtitle', 'Clear answers to the most common questions about the PharmaPulse platform.')}
              </p>
            </div>

            {/* Accordion List */}
            <div className="space-y-3.5">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl transition-all duration-200 border ${
                      isOpen
                        ? 'bg-white border-emerald-300 shadow-md ring-1 ring-emerald-500/20'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="w-full text-left px-5 py-4.5 flex items-center justify-between gap-4 focus:outline-none"
                      aria-expanded={isOpen}
                    >
                      <span className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-3">
                        <span className="text-xs font-extrabold text-emerald-600 bg-emerald-50 w-6 h-6 rounded-full flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-emerald-600' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 animate-in fade-in duration-150">
                        <p>{faq.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* More Help Prompt */}
            <div className="mt-10 p-5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-center flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-left">
                <p className="text-xs font-bold text-emerald-950">Have a specific question not covered here?</p>
                <p className="text-xs text-emerald-700">Our customer and pharmacy support team is ready to help you.</p>
              </div>
              <Link
                to="/support"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shrink-0 shadow-xs"
              >
                <span>Visit Help Center</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* ===================================================================
            CALL TO ACTION BANNER
        =================================================================== */}
        <section className="py-16 sm:py-20 bg-gradient-to-tr from-slate-900 via-slate-900 to-emerald-950 text-white text-center relative overflow-hidden">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 relative z-10">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              {t('landing.ctaHeading', 'Ready to Build a Resilient Medicine Supply Network?')}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto font-normal">
              {t('landing.ctaSubheading', 'Join thousands of patients, verified chemists, and healthcare administrators today.')}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-4">
              <Link
                to="/login?panel=customer"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs shadow-md transition-colors"
              >
                {t('landing.ctaCustomerBtn', 'Search Medicines as Customer')}
              </Link>
              <Link
                to="/login?panel=pharmacy"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors"
              >
                {t('landing.ctaPharmacyBtn', 'Register Your Pharmacy')}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
