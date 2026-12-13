import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  FileText,
  Lock,
  Bell,
  Sliders,
  Info,
  CheckCircle2,
  AlertCircle,
  Save,
  LogOut,
  Mail,
  Phone,
  MapPin,
  Clock,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LanguageSelector } from '../../components/LanguageSelector';
import { ThemeToggleCard } from '../../components/ThemeToggleCard';
import { PasswordInput } from '../../components/PasswordInput';
import {
  PasswordStrengthMeter,
  isPasswordStrong,
} from '../../components/PasswordStrengthMeter';
import { EmailOTPVerification } from '../../components/EmailOTPVerification';
import api from '../../api/client';

const SECTIONS = [
  { id: 'profile', label: 'Pharmacy Profile', icon: Building2 },
  { id: 'licence', label: 'Licence & Verification', icon: FileText },
  { id: 'security', label: 'Security', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'preferences', label: 'Business Preferences', icon: Sliders },
  { id: 'account', label: 'Account Information', icon: Info },
];

const DEFAULT_PHARMACY_SETTINGS = {
  profile: {
    pharmacy_name: '',
    owner_name: '',
    email: '',
    contact_phone: '',
    address: '',
    city: '',
    operating_hours: '09:00 AM – 09:30 PM',
  },
  licence: {
    drug_license_no: '',
    pharmacy_reg_no: '',
    issuing_authority: '',
    license_valid_until: '',
    status: 'verified',
    license_doc_name: '',
    has_license_doc: false,
  },
  notifications: {
    low_stock_alerts: true,
    expiry_alerts: true,
    recall_alerts: true,
    new_customer_requests: true,
    inventory_notifications: true,
  },
  preferences: {
    default_inventory_view: 'all_batches',
    low_stock_threshold: 20,
    expiry_warning_days: 30,
    auto_transfer_broadcast: true,
    language: 'en',
    date_format: 'DD/MM/YYYY',
  },
  security: {
    session_timeout_minutes: 60,
  },
};

export const PharmacySettings = () => {
  const { user, refreshUser, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('profile');
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const [savedSettings, setSavedSettings] = useState(DEFAULT_PHARMACY_SETTINGS);
  const [draftSettings, setDraftSettings] = useState(DEFAULT_PHARMACY_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  // Password Change State
  const [verificationToken, setVerificationToken] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingSettings(true);
      try {
        const res = await api.get('/pharmacy/settings');
        if (!active) return;
        const loaded = {
          profile: { ...DEFAULT_PHARMACY_SETTINGS.profile, ...(res.data?.profile || {}) },
          licence: { ...DEFAULT_PHARMACY_SETTINGS.licence, ...(res.data?.licence || {}) },
          notifications: { ...DEFAULT_PHARMACY_SETTINGS.notifications, ...(res.data?.notifications || {}) },
          preferences: { ...DEFAULT_PHARMACY_SETTINGS.preferences, ...(res.data?.preferences || {}) },
          security: { ...DEFAULT_PHARMACY_SETTINGS.security, ...(res.data?.security || {}) },
        };
        setSavedSettings(loaded);
        setDraftSettings(loaded);
        if (loaded.preferences.language && loaded.preferences.language !== i18n.language) {
          i18n.changeLanguage(loaded.preferences.language);
        }
      } catch (err) {
        console.error('Failed to load pharmacy settings:', err);
      } finally {
        if (active) setLoadingSettings(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const showBanner = (type, text) => {
    setStatusMsg({ type, text });
    if (type === 'success') {
      setTimeout(() => {
        setStatusMsg((prev) => (prev.text === text ? { type: '', text: '' } : prev));
      }, 4500);
    }
  };

  const handleSaveSettings = async (e, label, includeProfile = false) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMsg({ type: '', text: '' });
    try {
      const payload = {
        profile: includeProfile
          ? {
              contact_phone: draftSettings.profile.contact_phone,
              address: draftSettings.profile.address,
              operating_hours: draftSettings.profile.operating_hours,
            }
          : null,
        notifications: draftSettings.notifications,
        preferences: {
          ...draftSettings.preferences,
          language: i18n.language || draftSettings.preferences.language || 'en',
        },
        security: draftSettings.security,
      };
      const res = await api.put('/pharmacy/settings', payload);
      const updated = {
        ...draftSettings,
        profile: { ...draftSettings.profile, ...(res.data?.profile || {}) },
        notifications: { ...DEFAULT_PHARMACY_SETTINGS.notifications, ...(res.data?.notifications || {}) },
        preferences: { ...DEFAULT_PHARMACY_SETTINGS.preferences, ...(res.data?.preferences || {}) },
        security: { ...DEFAULT_PHARMACY_SETTINGS.security, ...(res.data?.security || {}) },
      };
      setSavedSettings(updated);
      setDraftSettings(updated);
      if (includeProfile) {
        await refreshUser();
      }
      showBanner('success', `${label} saved successfully.`);
    } catch (err) {
      showBanner('error', err.response?.data?.detail || 'Unable to save settings. Please try again.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCancelSettings = () => {
    setDraftSettings(savedSettings);
    if (savedSettings.preferences.language && savedSettings.preferences.language !== i18n.language) {
      i18n.changeLanguage(savedSettings.preferences.language);
    }
    setStatusMsg({ type: '', text: '' });
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    if (!verificationToken) {
      showBanner('error', 'Please verify the 6-digit security code sent to your registered email first.');
      return;
    }
    if (!currentPassword) {
      showBanner('error', 'Please enter your current password.');
      return;
    }
    if (!isPasswordStrong(newPassword)) {
      showBanner('error', 'New password must satisfy all password strength requirements.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showBanner('error', 'New password and confirmation do not match.');
      return;
    }

    setIsSubmittingPassword(true);
    try {
      await api.post('/auth/change-password', {
        email: user?.email,
        verification_token: verificationToken,
        current_password: currentPassword,
        new_password: newPassword,
      });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setVerificationToken(null);
      showBanner('success', 'Password updated successfully.');
    } catch (err) {
      showBanner('error', err.response?.data?.detail || 'Failed to update password. Please verify your current password.');
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
        <h1 className="text-2xl font-black text-navy-900 tracking-tight">
          {t('menu.settings', 'Pharmacy Settings')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage your pharmacy profile, licence details, security, inventory alerts, and business preferences.
        </p>
      </div>

      {/* Status Banner */}
      {statusMsg.text && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg({ type: '', text: '' })}
            className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Section Navigation */}
        <nav className="lg:col-span-4 bg-white rounded-3xl p-3 border border-slate-200 shadow-xs flex lg:flex-col gap-1 overflow-x-auto">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setActiveSection(sec.id);
                  setStatusMsg({ type: '', text: '' });
                }}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer text-left ${
                  isActive
                    ? 'bg-navy-950 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Section */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
          {/* A. PHARMACY PROFILE */}
          {activeSection === 'profile' && (
            <form
              onSubmit={(e) => handleSaveSettings(e, 'Pharmacy profile', true)}
              className="space-y-6"
            >
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Pharmacy Profile</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update your store contact number, address, and operating hours.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Pharmacy Name</label>
                  <input
                    type="text"
                    disabled
                    value={draftSettings.profile.pharmacy_name || user?.pharmacy?.name || ''}
                    className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Owner Name</label>
                  <input
                    type="text"
                    disabled
                    value={draftSettings.profile.owner_name || user?.full_name || ''}
                    className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Registered Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      disabled
                      value={draftSettings.profile.email || user?.email || ''}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Contact Number</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={draftSettings.profile.contact_phone}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          profile: { ...prev.profile, contact_phone: e.target.value },
                        }))
                      }
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Pharmacy Address</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={draftSettings.profile.address}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          profile: { ...prev.profile, address: e.target.value },
                        }))
                      }
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Operating Hours</label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={draftSettings.profile.operating_hours}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          profile: { ...prev.profile, operating_hours: e.target.value },
                        }))
                      }
                      placeholder="e.g. 09:00 AM – 09:30 PM (Mon–Sat)"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCancelSettings}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSettings || loadingSettings}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          )}

          {/* B. LICENCE & VERIFICATION */}
          {activeSection === 'licence' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Licence &amp; Verification</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verified drug licence details are locked for regulatory compliance.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Drug Licence Number</span>
                  <p className="font-mono font-extrabold text-navy-900 text-sm">
                    {draftSettings.licence.drug_license_no || user?.pharmacy?.drug_license_no || 'Registered'}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Verification Status</span>
                  <p className="font-extrabold text-emerald-700 capitalize text-sm">
                    {String(draftSettings.licence.status || user?.pharmacy?.status || 'verified').replace(/_/g, ' ')}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Licence Expiry Date</span>
                  <p className="font-bold text-navy-900">
                    {draftSettings.licence.license_valid_until || user?.pharmacy?.license_valid_until || 'Valid on file'}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Licence Document</span>
                  <p className="font-bold text-navy-900 truncate">
                    {draftSettings.licence.license_doc_name || (draftSettings.licence.has_license_doc ? 'Uploaded on file' : 'Pending upload')}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-bold">Need to update your licence document?</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Updated documents are submitted through the official verification portal for State Admin review.
                  </p>
                </div>
                <Link
                  to={`/pharmacy/application-status?email=${encodeURIComponent(user?.email || '')}`}
                  className="px-4 py-2 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>Open Verification Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* C. SECURITY */}
          {activeSection === 'security' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Security</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update your password and manage your pharmacy account session.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold text-navy-900 mb-2">
                    Step 1: Verify your registered email address
                  </p>
                  <EmailOTPVerification
                    email={user?.email || ''}
                    purpose="password_change"
                    buttonText="Send Security Code"
                    onVerified={(token) => {
                      setVerificationToken(token);
                      setStatusMsg({ type: '', text: '' });
                    }}
                  />
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-navy-900">
                      Step 2: Enter current and new password
                    </span>
                    {!verificationToken && (
                      <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                        Email verification required
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <PasswordInput
                      id="pharmacyCurrentPassword"
                      name="currentPassword"
                      label="Current Password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      disabled={!verificationToken || isSubmittingPassword}
                    />
                    <PasswordInput
                      id="pharmacyNewPassword"
                      name="newPassword"
                      label="New Password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password"
                      disabled={!verificationToken || isSubmittingPassword}
                    />
                    <PasswordInput
                      id="pharmacyConfirmPassword"
                      name="confirmPassword"
                      label="Confirm Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      disabled={!verificationToken || isSubmittingPassword}
                    />
                  </div>

                  <PasswordStrengthMeter password={newPassword} />

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPassword('');
                        setNewPassword('');
                        setConfirmPassword('');
                      }}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!verificationToken || !isPasswordStrong(newPassword) || newPassword !== confirmPassword || isSubmittingPassword}
                      className="px-5 py-2.5 bg-navy-950 hover:bg-navy-900 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{isSubmittingPassword ? 'Updating...' : 'Save Password'}</span>
                    </button>
                  </div>
                </form>
              </div>

              <form
                onSubmit={(e) => handleSaveSettings(e, 'Security preferences')}
                className="pt-5 border-t border-slate-100 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Session Timeout Preference</p>
                    <p className="text-[11px] text-slate-500">Choose how long your pharmacy session stays active when idle.</p>
                  </div>
                  <select
                    value={draftSettings.security.session_timeout_minutes}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        security: { ...prev.security, session_timeout_minutes: Number(e.target.value) },
                      }))
                    }
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                  >
                    <option value={30}>30 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={120}>2 hours</option>
                    <option value={240}>4 hours</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="px-4 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out of Current Session</span>
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleCancelSettings}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingSettings || loadingSettings}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingSettings ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* D. NOTIFICATIONS */}
          {activeSection === 'notifications' && (
            <form onSubmit={(e) => handleSaveSettings(e, 'Notification preferences')} className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Notifications</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select which store, inventory, and customer alerts you want to receive.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: 'low_stock_alerts',
                    title: 'Low-Stock Alerts',
                    desc: 'Notify when medicine batches fall below your stock threshold.',
                  },
                  {
                    key: 'expiry_alerts',
                    title: 'Medicine Expiry Alerts',
                    desc: 'Receive early warnings for batches approaching expiration.',
                  },
                  {
                    key: 'recall_alerts',
                    title: 'Medicine Recall Alerts',
                    desc: 'Urgent alerts when a batch in your inventory is recalled.',
                  },
                  {
                    key: 'new_customer_requests',
                    title: 'New Customer Requests',
                    desc: 'Notify when customers place 48-hour QR pickup holds at your pharmacy.',
                  },
                  {
                    key: 'inventory_notifications',
                    title: 'Important Inventory Notifications',
                    desc: 'Purchase order, stock reconciliation, and coordination updates.',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer hover:bg-slate-100/60"
                  >
                    <div>
                      <span className="font-bold text-xs text-navy-900 block">{item.title}</span>
                      <span className="text-[11px] text-slate-500">{item.desc}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(draftSettings.notifications[item.key])}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          notifications: { ...prev.notifications, [item.key]: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 shrink-0"
                    />
                  </label>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCancelSettings}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSettings || loadingSettings}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          )}

          {/* E. BUSINESS PREFERENCES */}
          {activeSection === 'preferences' && (
            <form onSubmit={(e) => handleSaveSettings(e, 'Business preferences')} className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Business Preferences</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure inventory display, stock and expiry alert thresholds, language, and date format.
                </p>
              </div>

              <div className="space-y-4">
                <ThemeToggleCard />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Default Inventory Display</p>
                    <p className="text-[11px] text-slate-500">Choose which batches appear first when opening Inventory.</p>
                  </div>
                  <select
                    value={draftSettings.preferences.default_inventory_view}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, default_inventory_view: e.target.value },
                      }))
                    }
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                  >
                    <option value="all_batches">All Active Batches</option>
                    <option value="expiring_soon">Expiring Soon First</option>
                    <option value="low_stock">Low Stock Items First</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5">
                    <label className="text-xs font-bold text-navy-900 block">Low-Stock Alert Threshold (Units)</label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={draftSettings.preferences.low_stock_threshold}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          preferences: { ...prev.preferences, low_stock_threshold: Number(e.target.value) || 10 },
                        }))
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                    />
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5">
                    <label className="text-xs font-bold text-navy-900 block">Expiry Warning Window (Days)</label>
                    <input
                      type="number"
                      min={7}
                      max={180}
                      value={draftSettings.preferences.expiry_warning_days}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          preferences: { ...prev.preferences, expiry_warning_days: Number(e.target.value) || 30 },
                        }))
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Language</p>
                    <p className="text-[11px] text-slate-500">Select your preferred console language.</p>
                  </div>
                  <LanguageSelector variant="light" />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Date Format</p>
                    <p className="text-[11px] text-slate-500">Choose how expiry and invoice dates are displayed.</p>
                  </div>
                  <select
                    value={draftSettings.preferences.date_format}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, date_format: e.target.value },
                      }))
                    }
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>

                <label className="flex items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer">
                  <div>
                    <span className="font-bold text-xs text-navy-900 block">Allow Inter-Pharmacy Stock Transfers</span>
                    <span className="text-[11px] text-slate-500">
                      Participate in nearby pharmacy stock coordination for near-expiry or shortage items.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(draftSettings.preferences.auto_transfer_broadcast)}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, auto_transfer_broadcast: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCancelSettings}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSettings || loadingSettings}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          )}

          {/* F. ACCOUNT INFORMATION */}
          {activeSection === 'account' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Account Information</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Overview of your pharmacy account status, approval standing, and support options.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Account Status</span>
                  <p className="font-extrabold text-emerald-700 flex items-center gap-1.5 text-sm">
                    <ShieldCheck className="w-4 h-4" />
                    {user?.is_active !== false ? 'Active Account' : 'Inactive'}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Approval Status</span>
                  <p className="font-extrabold text-navy-900 capitalize text-sm">
                    {String(draftSettings.licence.status || user?.pharmacy?.status || 'verified').replace(/_/g, ' ')}
                  </p>
                </div>
              </div>

              <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-2 text-xs">
                <h3 className="font-extrabold text-navy-900">Pharmacy Support</h3>
                <p className="text-slate-600">
                  Need help with inventory management, licence verification, or customer pickup holds?
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-4">
                  <span className="font-bold text-navy-900 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    support@pharmapulse.health
                  </span>
                  <Link to="/support" className="font-bold text-emerald-700 hover:text-emerald-800 underline">
                    Open Support Center
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
