import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  User,
  Building2,
  ShieldCheck,
  Search,
  ArrowRight,
  Sparkles,
  FileText,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';

export const RegisterGateway = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-slate-900 flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8 font-sans">
      {/* Top Header */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <Logo size="lg" variant="auth" showText={true} textClass="text-white" pulseColor="text-emerald-400" />
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-slate-200 border border-white/20 rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            <span>Sign In</span>
          </Link>
          <LanguageSelector variant="dark" />
        </div>
      </div>

      {/* Main Choice Section */}
      <div className="max-w-4xl w-full mx-auto my-8 space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 rounded-full text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Secure Healthcare Onboarding
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Select Your Registration Portal
          </h1>
          <p className="text-sm text-slate-300 max-w-xl mx-auto">
            Choose how you wish to join the PharmaPulse network. Ordinary customers and licensed pharmacies use separate, role-protected workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Customer Registration Card */}
          <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-2xl flex flex-col justify-between card-hover">
            <div className="space-y-4">
              <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shadow-xs">
                <User className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                  Patients & Public
                </span>
                <h2 className="text-xl font-black text-navy-900 mt-2">
                  Customer Account
                </h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Fast and simple registration for patients looking for verified medicine stock, nearby pharmacy availability, and prescription holds.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Search real-time stock across licensed pharmacies</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>Reserve scarce medicines before visiting the store</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>No licence or government documents required</span>
                </li>
              </ul>
            </div>

            <Link
              to="/register/customer"
              className="mt-8 w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
            >
              <span>Register as Customer</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Pharmacy Owner Registration Card */}
          <div className="bg-gradient-to-b from-navy-900 to-navy-950 rounded-3xl p-8 border border-emerald-500/30 shadow-2xl text-white flex flex-col justify-between card-hover relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="space-y-4">
              <div className="w-14 h-14 bg-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center shadow-xs border border-emerald-500/30">
                <Building2 className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 bg-emerald-500/20 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  Licensed Retailers & Chemists
                </span>
                <h2 className="text-xl font-black text-white mt-2">
                  Pharmacy Owner Account
                </h2>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  For registered chemist shops, hospital pharmacies, and retail dispensaries. Requires valid government-issued Drug Licence document verification.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-300 pt-2 border-t border-navy-800">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Multi-horizon AI demand forecasting & shortage alerts</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>FEFO dynamic batch management & expiry loss triage</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span><strong>Requires Government Drug Licence document upload</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>Admin reviews documents before dashboard login is enabled</span>
                </li>
              </ul>
            </div>

            <Link
              to="/register/pharmacy"
              className="mt-8 w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
            >
              <span>Submit Pharmacy Licence Application</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Existing Application Status Lookup Banner */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <p className="text-xs font-bold text-white">Already applied for Pharmacy Registration?</p>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Check real-time document verification status with your Drug Licence number or email.
            </p>
          </div>
          <Link
            to="/pharmacy/application-status"
            className="px-4 py-2 bg-white hover:bg-slate-100 text-navy-950 rounded-xl text-xs font-bold transition-colors shadow-xs flex-shrink-0"
          >
            Check Application Status
          </Link>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-slate-400 py-2">
        <p>Already have an approved account? <Link to="/login" className="text-emerald-400 font-bold hover:underline">Sign In</Link></p>
      </div>
    </div>
  );
};

