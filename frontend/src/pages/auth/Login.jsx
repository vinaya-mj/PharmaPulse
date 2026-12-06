import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Users,
  Building2,
  Brain,
  ChevronRight,
  Info,
  Clock,
  Film,
  Eye,
  EyeOff,
  Sparkles,
  ArrowLeft,
  Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { TutorialModal } from '../../components/TutorialModal';

const PANEL_CONFIGS = {
  customer: {
    id: 'customer',
    name: 'Customer',
    fullTitle: 'Customer Portal',
    welcomeHeading: 'Welcome to Customer Portal',
    roleTag: 'Patients & Public',
    icon: Users,
    accentColor: 'blue',
    activeTabClass: 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20',
    indicatorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    buttonClass: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-600/20 focus:ring-emerald-500',
    buttonText: 'Sign In as Customer',
    subtitle: 'Sign in to search genuine medicines, check live inventory, and locate verified nearby pharmacies.',
    canRegister: true,
    registerLink: '/register/customer',
    registerLabel: 'Register as Customer',
    registerNote: 'No Drug Licence required for customer accounts.',
  },
  pharmacy: {
    id: 'pharmacy',
    name: 'Pharmacy',
    fullTitle: 'Pharmacy Owner Portal',
    welcomeHeading: 'Pharmacy Owner Sign In',
    roleTag: 'Chemists & Store Owners',
    icon: Building2,
    accentColor: 'emerald',
    activeTabClass: 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20',
    indicatorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    buttonClass: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-600/20 focus:ring-emerald-500',
    buttonText: 'Sign In to Pharmacy Portal',
    subtitle: 'Sign in to manage pharmacy inventory, FEFO batch expiries, sales records, AI demand predictions, and stock coordination.',
    canRegister: true,
    registerLink: '/register/pharmacy',
    registerLabel: 'Register your Pharmacy',
    registerNote: 'Statutory Drug Licence (Form 20/21) required during registration.',
  },
  admin: {
    id: 'admin',
    name: 'Admin',
    fullTitle: 'State Drug Administration',
    welcomeHeading: 'State Drug Authority & Admin Login',
    roleTag: 'Regulators & State Admins',
    icon: ShieldCheck,
    accentColor: 'slate',
    activeTabClass: 'bg-slate-900 text-white shadow-md shadow-slate-900/20',
    indicatorClass: 'bg-slate-100 text-slate-800 border-slate-300',
    buttonClass: 'bg-slate-900 hover:bg-slate-800 text-white shadow-md shadow-slate-900/20 focus:ring-slate-900',
    buttonText: 'Sign In to Admin Console',
    subtitle: 'Sign in to inspect pharmacy licence applications, verify chemist documents, and oversee statewide distribution governance.',
    canRegister: false,
    registerNote: 'Administrative accounts are provisioned internally by the State Drug Control Department. Public registration is closed.',
  },
};

const getDashboardForUser = (u) => {
  const r = u?.role;
  const isAdmin = ['admin', 'state_admin', 'STATE_ADMIN'].includes(r);
  if (r === 'customer') return '/customer/dashboard';
  if (r === 'pharmacy_owner') {
    const st = u?.pharmacy?.status;
    if (['approved', 'verified'].includes(st)) {
      return '/pharmacy/dashboard';
    }
    return `/pharmacy/application-status?email=${encodeURIComponent(u?.email || '')}`;
  }
  if (isAdmin) return '/admin/dashboard';
  return '/login';
};

const panelMatchesRole = (panelId, r) => {
  if (panelId === 'customer') return r === 'customer';
  if (panelId === 'pharmacy') return r === 'pharmacy_owner';
  if (panelId === 'admin') return ['admin', 'state_admin', 'STATE_ADMIN'].includes(r);
  return false;
};

export const Login = () => {
  const { login, logout, user: authUser, isAuthenticated, role: authRole } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const explicitPanel = searchParams.get('panel');
  const rawPanel = explicitPanel || 'customer';
  // Map legacy 'ai' panel URL parameter cleanly to 'pharmacy'
  const initialPanel = rawPanel === 'ai' ? 'pharmacy' : rawPanel;
  const selectedPanel = PANEL_CONFIGS[initialPanel] ? initialPanel : 'customer';

  const expired = searchParams.get('expired');
  const registered = searchParams.get('registered');
  const pendingApproval = searchParams.get('pending_approval');
  const { t } = useTranslation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [unapprovedInfo, setUnapprovedInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tutorialModalTab, setTutorialModalTab] = useState(null);

  const panelConfig = PANEL_CONFIGS[selectedPanel];
  const IconComponent = panelConfig.icon;
  const isWrongPanelWhileLoggedIn =
    isAuthenticated && Boolean(authRole) && Boolean(explicitPanel) && !panelMatchesRole(selectedPanel, authRole);

  // If already logged in and visiting /login (or matching panel), send directly to their authorized dashboard
  React.useEffect(() => {
    if (isAuthenticated && authUser && !isWrongPanelWhileLoggedIn) {
      navigate(getDashboardForUser(authUser), { replace: true });
    }
  }, [isAuthenticated, authUser, isWrongPanelWhileLoggedIn, navigate]);

  const handlePanelChange = (newPanel) => {
    setError('');
    setUnapprovedInfo(null);
    setSearchParams({ panel: newPanel }, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnapprovedInfo(null);

    if (isAuthenticated && authUser) {
      if (!panelMatchesRole(selectedPanel, authRole)) {
        setError('You do not have permission to access this panel. Please sign out to switch accounts.');
        return;
      }
      navigate(getDashboardForUser(authUser), { replace: true });
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your email address or username.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);

    try {
      const loggedInUser = await login(cleanEmail, password, selectedPanel);
      // Always redirect strictly based on backend-verified role & pharmacy approval status
      navigate(getDashboardForUser(loggedInUser), { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'object' && detail !== null) {
        if (Array.isArray(detail)) {
          const msg = detail.map((d) => d.msg).join(', ');
          setError(msg || 'Invalid login details. Please check your credentials.');
        } else if (detail.error === 'PHARMACY_NOT_APPROVED') {
          setUnapprovedInfo(detail);
          setError(detail.message || 'Access restricted. Please review your account status.');
        } else if (detail.error === 'ROLE_PORTAL_MISMATCH') {
          setError(detail.message || 'Account Role Mismatch: Please select the portal matching your account role.');
        } else {
          setError(detail.message || 'Authentication failed. Please verify your credentials.');
        }
      } else if (typeof detail === 'string') {
        setError(detail);
      } else if (!err.response || err.response.status === 404 || err.response.status >= 500) {
        setError('Unable to reach the PharmaPulse server. Please try again in a moment.');
      } else {
        setError('Invalid email or password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUseDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 flex flex-col justify-between selection:bg-emerald-500 selection:text-white">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-colors" />
          <Logo size="md" showText={true} textClass="text-slate-900" pulseColor="text-emerald-600" isNavbarLogo={true} />
        </Link>

        <div className="flex items-center gap-3">
          <LanguageSelector />
          <Link
            to="/"
            className="text-xs font-semibold text-slate-600 hover:text-emerald-700 hidden sm:inline-block"
          >
            {t('nav.home', 'Home')}
          </Link>
        </div>
      </header>

      {/* Main Container: Split Healthcare Layout */}
      <main className="flex-grow flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="w-full max-w-5xl bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-200/60 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* =================================================================
              LEFT COLUMN: Healthcare Visual & Highlights (40%)
          ================================================================= */}
          <div className="lg:col-span-5 bg-gradient-to-br from-emerald-900 via-slate-900 to-teal-950 p-6 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
            {/* Background decorative elements */}
            <div className="absolute top-0 right-0 w-72 h-72 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-72 h-72 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="space-y-6 relative z-10">
              <Logo size="lg" variant="auth" showText={true} textClass="text-white" pulseColor="text-emerald-400" />

              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>State Verified Network</span>
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-snug">
                  Intelligent Healthcare Supply Chain
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                  Connecting patients, licensed pharmacies, and state regulators in a single secure ecosystem.
                </p>
              </div>

              {/* Highlights List */}
              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <span>Real-time medicine search with live pharmacy inventory</span>
                </div>
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <span>48-hour secure QR reservation passes</span>
                </div>
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <span>AI shortage forecasting & FEFO expiry waste elimination</span>
                </div>
                <div className="flex items-start gap-3 text-xs text-slate-200">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <span>Form 20/21 statutory licence compliance verification</span>
                </div>
              </div>
            </div>

            {/* Quick Demo Accounts Pill Box */}
            <div className="mt-8 pt-6 border-t border-slate-700/60 relative z-10 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t('auth.demoCredsTitle', 'Quick Demo Accounts')}
                </p>
                <span className="text-[10px] text-emerald-400 font-semibold">1-Click Autofill</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    handlePanelChange('customer');
                    handleUseDemo('customer@example.com', 'Customer123!');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-left border border-slate-700 transition-colors"
                >
                  <p className="font-bold text-slate-200">Customer</p>
                  <p className="text-[10px] text-slate-400 truncate">customer@example.com</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handlePanelChange('pharmacy');
                    handleUseDemo('pharmacy@example.com', 'Pharmacy123!');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-left border border-slate-700 transition-colors"
                >
                  <p className="font-bold text-slate-200">Pharmacy Owner</p>
                  <p className="text-[10px] text-slate-400 truncate">pharmacy@example.com</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handlePanelChange('admin');
                    handleUseDemo('admin@pharmapulse.gov.in', 'StateAdmin123!');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-left border border-slate-700 transition-colors"
                >
                  <p className="font-bold text-slate-200">State Admin</p>
                  <p className="text-[10px] text-slate-400 truncate">admin@pharmapulse.gov.in</p>
                </button>
              </div>
            </div>
          </div>

          {/* =================================================================
              RIGHT COLUMN: Interactive Login Form (60%)
          ================================================================= */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
            <div>
              {/* Role Selection Tabs (Strictly 3 Panels) */}
              <div className="space-y-2 mb-6">
                <p className="text-xs font-bold text-slate-600">
                  {t('auth.selectRole', 'Select Portal Role:')}
                </p>
                <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200">
                  {Object.values(PANEL_CONFIGS).map((panel) => {
                    const isSelected = selectedPanel === panel.id;
                    const TabIcon = panel.icon;
                    return (
                      <button
                        key={panel.id}
                        type="button"
                        onClick={() => handlePanelChange(panel.id)}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all shadow-xs ${
                          isSelected
                            ? panel.activeTabClass
                            : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
                        }`}
                      >
                        <TabIcon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{panel.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Role Indicator Card */}
              <div className={`p-4 rounded-2xl border mb-6 flex items-start gap-3.5 ${panelConfig.indicatorClass}`}>
                <div className="p-2 rounded-xl bg-white shadow-xs shrink-0 mt-0.5">
                  <IconComponent className="w-5 h-5 text-slate-800" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {panelConfig.welcomeHeading}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {panelConfig.subtitle}
                  </p>
                </div>
              </div>

              {/* Flash / Status Alerts */}
              {isWrongPanelWhileLoggedIn && (
                <div className="mb-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3 text-xs text-rose-900">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold text-rose-900">
                        You do not have permission to access this panel.
                      </p>
                      <p className="text-[11px] text-rose-700 mt-0.5">
                        You are currently signed in as <strong>{String(authRole).replace(/_/g, ' ')}</strong>. To access the {panelConfig.name} Panel, please sign out first and sign in with an authorized account.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate(getDashboardForUser(authUser), { replace: true })}
                      className="px-3.5 py-2 bg-navy-950 hover:bg-navy-900 text-white rounded-xl font-bold text-xs cursor-pointer"
                    >
                      Return to My Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setError('');
                      }}
                      className="px-3.5 py-2 bg-white hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl font-bold text-xs cursor-pointer"
                    >
                      Sign Out &amp; Switch Account
                    </button>
                  </div>
                </div>
              )}

              {expired && (
                <div className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-800">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Your session has expired. Please sign in again.</span>
                </div>
              )}

              {registered && (
                <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Registration successful! Please sign in with your credentials.</span>
                </div>
              )}

              {error && (
                <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-bold">{error}</p>
                    {unapprovedInfo && unapprovedInfo.pharmacy_id && (
                      <div className="mt-2">
                        <Link
                          to={`/pharmacy/application-status?email=${encodeURIComponent(email)}`}
                          className="inline-flex items-center gap-1 font-bold text-rose-900 underline hover:no-underline"
                        >
                          <span>Check Pharmacy Verification Status</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Email / Username */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    {t('auth.emailLabel', 'Email Address or Username')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t('auth.emailPlaceholder', 'name@example.com')}
                      required
                      autoComplete="username"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Password with Show/Hide toggle */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700">
                      {t('auth.passwordLabel', 'Password')} <span className="text-rose-500">*</span>
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                    >
                      {t('auth.forgotPassword', 'Forgot Password?')}
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t('auth.passwordPlaceholder', 'Enter your secure password')}
                      required
                      autoComplete="current-password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600 border-slate-300 focus:ring-emerald-500"
                    />
                    <span className="text-slate-600">{t('auth.rememberMe', 'Remember me on this device')}</span>
                  </label>
                </div>

                {/* Sign In Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3 px-5 rounded-xl text-xs font-bold text-white transition-all flex items-center justify-center gap-2 ${panelConfig.buttonClass} disabled:opacity-50`}
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{t('auth.signingIn', 'Verifying credentials...')}</span>
                    </>
                  ) : (
                    <>
                      <span>{panelConfig.buttonText}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Bottom Register / Notice Section */}
            <div className="pt-4 border-t border-slate-100 text-center">
              {panelConfig.canRegister ? (
                <p className="text-xs text-slate-600">
                  {t('auth.dontHaveAccount', "Don't have an account?")}{' '}
                  <Link
                    to={panelConfig.registerLink}
                    className="font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
                  >
                    {panelConfig.registerLabel}
                  </Link>
                </p>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed max-w-md mx-auto">
                  <Info className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
                  {panelConfig.registerNote}
                </p>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-xs text-slate-400 border-t border-slate-200/60 bg-white">
        <p>© {new Date().getFullYear()} PharmaPulse. {t('allRightsReserved', 'All rights reserved.')}</p>
      </footer>

      {/* Tutorial Video / Demo Modal if opened */}
      {tutorialModalTab && (
        <TutorialModal
          portalTab={tutorialModalTab}
          onClose={() => setTutorialModalTab(null)}
        />
      )}
    </div>
  );
};
