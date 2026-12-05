import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck,
  AlertTriangle,
  Phone,
  Mail,
  MapPin,
  Heart,
  ExternalLink
} from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { Logo } from './Logo';

export const PublicFooter = () => {
  const { t } = useTranslation();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      {/* Statutory Emergency Disclaimer Banner */}
      <div className="bg-emerald-950/70 border-b border-emerald-800/40 py-3.5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 text-center text-xs text-emerald-200">
          <AlertTriangle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{t('footer.emergencyDisclaimer', 'Statutory Medical Notice: PharmaPulse is a digital healthcare coordination platform. In medical emergencies, please dial 112 or visit the nearest hospital emergency room immediately.')}</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center">
              <Logo size="md" showText={true} textClass="text-white" pulseColor="text-emerald-400" />
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              {t('landing.heroDesc', 'PharmaPulse helps customers find medicines, pharmacies manage inventory, and administrators monitor medicine availability through intelligent AI-powered technology.')}
            </p>

            <div className="pt-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                {t('language', 'Language')}
              </p>
              <LanguageSelector variant="dark" />
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">
              {t('footer.company', 'Platform')}
            </p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('nav.home', 'Home')}
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('nav.aboutUs', 'About Us')}
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('nav.howItWorks', 'How It Works')}
                </Link>
              </li>
              <li>
                <a href="/#features" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('nav.features', 'Features')}
                </a>
              </li>
              <li>
                <a href="/#faqs" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('nav.faqs', 'FAQs')}
                </a>
              </li>
            </ul>
          </div>

          {/* Dedicated Portals */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">
              {t('nav.portals', 'Portals')}
            </p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/login?panel=customer" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('auth.roleCustomer', 'Customer Portal')}
                </Link>
              </li>
              <li>
                <Link to="/login?panel=pharmacy" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('auth.rolePharmacy', 'Pharmacy Owner Portal')}
                </Link>
              </li>
              <li>
                <Link to="/login?panel=admin" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('auth.roleAdmin', 'State Drug Administration')}
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors">
                  {t('register', 'New Registration')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Legal */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-200">
              {t('footer.legal', 'Support & Legal')}
            </p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/support" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('nav.support', 'Contact / Support')}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('footer.privacy', 'Privacy Policy')}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-slate-400 hover:text-emerald-400 transition-colors">
                  {t('footer.terms', 'Terms of Service')}
                </Link>
              </li>
              <li className="pt-2 text-slate-500 text-[11px]">
                <span>State Drug Control Governance Architecture • 2026</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} PharmaPulse. {t('allRightsReserved', 'All rights reserved.')}</p>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-slate-400 transition-colors">{t('footer.privacy', 'Privacy')}</Link>
            <span>•</span>
            <Link to="/terms" className="hover:text-slate-400 transition-colors">{t('footer.terms', 'Terms')}</Link>
            <span>•</span>
            <Link to="/support" className="hover:text-slate-400 transition-colors">{t('nav.support', 'Support')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
