import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Menu,
  X,
  ArrowRight,
  ShieldCheck,
  LayoutDashboard,
  Search,
  Sparkles,
  HeartHandshake,
  Sun,
  Moon,
} from 'lucide-react';
import { Logo } from './Logo';
import { LanguageSelector } from './LanguageSelector';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const PublicNavbar = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { isAuthenticated, role } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getDashboardLink = () => {
    if (role === 'customer') return '/customer/dashboard';
    if (role === 'pharmacy_owner') return '/pharmacy/dashboard';
    if (['admin', 'state_admin', 'STATE_ADMIN'].includes(role)) return '/admin/dashboard';
    return '/customer/dashboard';
  };

  const navLinks = [
    { name: t('nav.home', 'Home'), path: '/' },
    { name: t('nav.aboutUs', 'About Us'), path: '/about' },
    { name: t('nav.howItWorks', 'How It Works'), path: '/how-it-works' },
    { name: t('nav.features', 'Features'), path: '/#features' },
    { name: t('nav.faqs', 'FAQs'), path: '/#faqs' },
    { name: t('nav.support', 'Contact / Support'), path: '/support' },
  ];

  const handleLinkClick = (path) => {
    setMobileMenuOpen(false);
    if (path.startsWith('/#')) {
      const el = document.getElementById(path.substring(2));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E5EAF0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo: [ Circular Icon ] PharmaPulse */}
          <Link to="/" className="flex items-center gap-3 group focus:outline-none" data-navbar-logo="true">
            <Logo size="md" showText={true} textClass="text-[#172B4D]" pulseColor="text-[#087F8C]" isNavbarLogo={true} />
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => handleLinkClick(link.path)}
                  className={`px-3 py-2 text-[14px] font-medium rounded-lg transition-colors duration-150 ${
                    isActive
                      ? 'text-[#087F8C] bg-[#EDF9F8] font-semibold'
                      : 'text-[#697586] hover:text-[#172B4D] hover:bg-[#F7F9FC]'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right Header Actions */}
          <div className="hidden lg:flex items-center gap-2.5">
            <LanguageSelector compact={true} />
            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 inline-flex items-center justify-center text-[#697586] hover:text-[#172B4D] bg-white hover:bg-[#F7F9FC] border border-[#E5EAF0] rounded-lg transition-colors cursor-pointer"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
            </button>
            {isAuthenticated ? (
              <Link
                to={getDashboardLink()}
                className="inline-flex items-center gap-2 px-4 h-9 text-[13px] font-semibold text-white bg-[#087F8C] hover:bg-[#066671] rounded-lg shadow-xs transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{t('nav.goToDashboard', 'Go to Dashboard')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex items-center px-3.5 h-9 text-[13px] font-semibold text-[#202938] hover:text-[#172B4D] hover:bg-[#F7F9FC] rounded-lg transition-colors border border-[#E5EAF0] bg-white"
                >
                  {t('nav.login', 'Sign In')}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 h-9 text-[13px] font-semibold text-white bg-[#087F8C] hover:bg-[#066671] rounded-lg shadow-xs transition-colors"
                >
                  <span>{t('nav.getStarted', 'Get Started')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 lg:hidden">
            <LanguageSelector compact={true} />
            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 inline-flex items-center justify-center text-[#697586] hover:text-[#172B4D] bg-white hover:bg-[#F7F9FC] border border-[#E5EAF0] rounded-lg transition-colors cursor-pointer"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-6 space-y-3 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => handleLinkClick(link.path)}
                className="px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-xl transition-colors"
              >
                {link.name}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {isAuthenticated ? (
              <Link
                to={getDashboardLink()}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold text-white bg-emerald-600 rounded-xl shadow-sm"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{t('nav.goToDashboard', 'Go to Dashboard')}</span>
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center py-2 text-xs font-bold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50"
                >
                  {t('nav.login', 'Sign In')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center py-2 text-xs font-semibold text-white bg-[#087F8C] rounded-lg"
                >
                  {t('nav.getStarted', 'Get Started')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
