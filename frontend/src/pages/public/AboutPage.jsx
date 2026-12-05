import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ShieldCheck,
  Target,
  HeartHandshake,
  Users,
  Building2,
  Brain,
  Layers,
  Award,
  ArrowRight
} from 'lucide-react';
import { PublicNavbar } from '../../components/PublicNavbar';
import { PublicFooter } from '../../components/PublicFooter';

export const AboutPage = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col selection:bg-emerald-500 selection:text-white">
      <PublicNavbar />

      <main className="flex-grow py-12 sm:py-20 bg-slate-50/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wide">
              {t('nav.aboutUs', 'About Us')}
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              Transforming Medicine Supply Chains with AI & Trust
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              PharmaPulse was founded to address one of healthcare's most critical paradoxes: patients desperately searching for lifesaving medications while nearby pharmacies face losses from expired stock.
            </p>
          </div>

          {/* Mission & Vision */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Target className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Our Mission</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                To guarantee that no patient ever leaves a chemist empty-handed in a medical crisis, and that no pharmacy loses vital operating capital to preventable medicine expiration waste.
              </p>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Our Vision</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                To establish an interconnected, nationwide intelligent health logistics fabric that unites citizens, licensed chemists, pharmaceutical distributors, and government regulators in real time.
              </p>
            </div>
          </div>

          {/* Core Pillars */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 text-center">Our Core Pillars</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center space-y-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50 text-emerald-600 flex items-center justify-center mx-auto border border-slate-100">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">100% Genuine & Verified</h3>
                <p className="text-xs text-slate-500">Every pharmacy is rigorously audited against state Form 20/21 drug licences.</p>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center space-y-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50 text-teal-600 flex items-center justify-center mx-auto border border-slate-100">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Intelligent Supply Network</h3>
                <p className="text-xs text-slate-500">Coordinating stock transfers and FEFO expiry queues across verified stores.</p>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center space-y-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50 text-blue-600 flex items-center justify-center mx-auto border border-slate-100">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Patient-First Care</h3>
                <p className="text-xs text-slate-500">Instant generic savings, verified availability, and 48-hour secure QR reservations.</p>
              </div>
            </div>
          </div>

          {/* CTA Box */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl p-8 sm:p-10 text-white text-center space-y-5 shadow-lg shadow-emerald-600/20">
            <h2 className="text-2xl sm:text-3xl font-extrabold">Join the PharmaPulse Health Network</h2>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-xl mx-auto">
              Whether you are an individual searching for vital medicine or a pharmacy owner optimizing stock, PharmaPulse is built for you.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link to="/login?panel=customer" className="px-5 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-xs hover:bg-slate-100 transition-colors">
                Explore Customer Portal
              </Link>
              <Link to="/login?panel=pharmacy" className="px-5 py-2.5 rounded-xl bg-emerald-800 text-white font-bold text-xs hover:bg-emerald-900 transition-colors">
                Register Your Pharmacy
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};
