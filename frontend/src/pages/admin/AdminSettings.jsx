import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  User,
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
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Logo } from '../../components/Logo';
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
  { id: 'account', label: 'Account & Profile', icon: User },
  { id: 'security', label: 'Security & Password', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'preferences', label: 'Preferences', icon: Sliders },
  { id: 'about', label: 'About PharmaPulse', icon: Info },
];

const DEFAULT_SETTINGS = {
  notifications: {
    pharmacy_approvals: true,
    medicine_recalls: true,
    security_notifications: true,
    stock_expiry_alerts: true,
    system_notifications: true,
  },
  preferences: {
    language: 'en',
    date_format: 'DD/MM/YYYY',
    compact_tables: false,
    default_landing_tab: 'dashboard',
  },
  security: {
    session_timeout_minutes: 60,
  },
};

export const AdminSettings = () => {
  const { user, role, refreshUser, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('account');
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // 1. Account & Profile State
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // 2. Security & Password State
  const [verificationToken, setVerificationToken] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

  // 3, 4 & Session Security persisted settings
  const [savedSettings, setSavedSettings] = useState(DEFAULT_SETTINGS);
  const [draftSettings, setDraftSettings] = useState(DEFAULT_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      setLoadingSettings(true);
      try {
        const res = await api.get('/admin/settings');
        if (!active) return;
        const loaded = {
          notifications: { ...DEFAULT_SETTINGS.notifications, ...(res.data?.notifications || {}) },
          preferences: { ...DEFAULT_SETTINGS.preferences, ...(res.data?.preferences || {}) },
          security: { ...DEFAULT_SETTINGS.security, ...(res.data?.security || {}) },
        };
        setSavedSettings(loaded);
        setDraftSettings(loaded);

        if (loaded.preferences.language && loaded.preferences.language !== i18n.language) {
          i18n.changeLanguage(loaded.preferences.language);
        }
        try {
          localStorage.setItem('pharmapulse_admin_prefs', JSON.stringify(loaded.preferences));
        } catch {
          // ignore storage errors
        }
      } catch (err) {
        console.error('Failed to load admin settings:', err);
      } finally {
        if (active) setLoadingSettings(false);
      }
    };
    loadSettings();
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

  // Save Account & Profile
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 2) {
      showBanner('error', 'Administrator name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    setStatusMsg({ type: '', text: '' });
    try {
      await api.patch('/auth/me', {
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      });
      await refreshUser();
      showBanner('success', 'Your account profile has been updated.');
    } catch (err) {
      showBanner('error', err.response?.data?.detail || 'Unable to update profile. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelProfile = () => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone || '');
    setStatusMsg({ type: '', text: '' });
  };

  // Save Notifications / Preferences / Security Settings to Database
  const handleSaveSettingsSection = async (e, sectionLabel) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMsg({ type: '', text: '' });
    try {
      const payload = {
        ...draftSettings,
        preferences: {
          ...draftSettings.preferences,
          language: i18n.language || draftSettings.preferences.language || 'en',
        },
      };
      const res = await api.put('/admin/settings', payload);
      const updated = {
        notifications: { ...DEFAULT_SETTINGS.notifications, ...(res.data?.notifications || {}) },
        preferences: { ...DEFAULT_SETTINGS.preferences, ...(res.data?.preferences || {}) },
        security: { ...DEFAULT_SETTINGS.security, ...(res.data?.security || {}) },
      };
      setSavedSettings(updated);
      setDraftSettings(updated);
      try {
        localStorage.setItem('pharmapulse_admin_prefs', JSON.stringify(updated.preferences));
      } catch {
        // ignore storage errors
      }
      showBanner('success', `${sectionLabel} saved successfully.`);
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

  // Change Password
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: '', text: '' });

    if (!verificationToken) {
      showBanner('error', 'Please verify the 6-digit security code sent to your email address first.');
      return;
    }
    if (!currentPassword) {
      showBanner('error', 'Please enter your current password.');
      return;
    }
    if (!isPasswordStrong(newPassword)) {
      showBanner('error', 'New password must meet all password strength requirements.');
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
      showBanner('success', 'Your password has been updated successfully.');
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
      {/* Page Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
        <h1 className="text-2xl font-black text-navy-900 tracking-tight">
          {t('menu.settings', 'Settings')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage your administrator account, security, notification preferences, and display options.
        </p>
      </div>

      {/* Confirmation / Error Banner */}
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

      {/* Main Layout: Clean Section Navigation + Content Panel */}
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

        {/* Active Section Content */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
          {/* 1. ACCOUNT & PROFILE */}
          {activeSection === 'account' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="pb-4 border-b border-slate-100 flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-xl shadow-md">
                  {(user?.full_name || 'A').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-black text-navy-900">Account &amp; Profile</h2>
                  <p className="text-xs text-slate-500">
                    Update your administrator name and contact information.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">
                    Administrator Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">
                    Contact Phone
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 9876543210"
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">
                    Account Role
                  </label>
                  <div className="relative">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      disabled
                      value={role === 'STATE_ADMIN' || role === 'state_admin' ? 'State Administrator' : 'System Administrator'}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCancelProfile}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          )}

          {/* 2. SECURITY & PASSWORD */}
          {activeSection === 'security' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Security &amp; Password</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update your password and manage your active administrator session.
                </p>
              </div>

              {/* Password Change Flow */}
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
                      id="adminCurrentPassword"
                      name="currentPassword"
                      label="Current Password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      disabled={!verificationToken || isSubmittingPassword}
                    />
                    <PasswordInput
                      id="adminNewPassword"
                      name="newPassword"
                      label="New Password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      disabled={!verificationToken || isSubmittingPassword}
                    />
                    <PasswordInput
                      id="adminConfirmPassword"
                      name="confirmPassword"
                      label="Confirm Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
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
                      className="px-5 py-2.5 bg-navy-950 hover:bg-navy-900 text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{isSubmittingPassword ? 'Updating...' : 'Save Password'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Session & Account Security Options */}
              <form
                onSubmit={(e) => handleSaveSettingsSection(e, 'Security preferences')}
                className="pt-5 border-t border-slate-100 space-y-4"
              >
                <h3 className="text-sm font-extrabold text-navy-900">Session Security</h3>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Inactivity Timeout Preference</p>
                    <p className="text-[11px] text-slate-500">
                      Choose how long your admin session remains active without activity.
                    </p>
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

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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

          {/* 3. NOTIFICATIONS */}
          {activeSection === 'notifications' && (
            <form
              onSubmit={(e) => handleSaveSettingsSection(e, 'Notification preferences')}
              className="space-y-6"
            >
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Notifications</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose which operational and regulatory alerts you want to receive.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: 'pharmacy_approvals',
                    title: 'Pharmacy Approval Notifications',
                    desc: 'Alerts when new pharmacies submit registration or licence documents for review.',
                  },
                  {
                    key: 'medicine_recalls',
                    title: 'Medicine Recall Alerts',
                    desc: 'Immediate notifications for active batch recall directives and affected pharmacies.',
                  },
                  {
                    key: 'security_notifications',
                    title: 'Security Notifications',
                    desc: 'Alerts for failed sign-in attempts, role mismatches, and account security events.',
                  },
                  {
                    key: 'stock_expiry_alerts',
                    title: 'Stock & Expiry Alerts',
                    desc: 'Warnings regarding critical medicine shortages and high-risk expiring batches.',
                  },
                  {
                    key: 'system_notifications',
                    title: 'Important System Notifications',
                    desc: 'General administrative updates, support tickets, and account security notices.',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer hover:bg-slate-100/60 transition-colors"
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
                          notifications: {
                            ...prev.notifications,
                            [item.key]: e.target.checked,
                          },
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

          {/* 4. PREFERENCES */}
          {activeSection === 'preferences' && (
            <form
              onSubmit={(e) => handleSaveSettingsSection(e, 'Display preferences')}
              className="space-y-6"
            >
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Preferences</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Personalize language, date formatting, and dashboard display behavior.
                </p>
              </div>

              <div className="space-y-4">
                <ThemeToggleCard />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Console Language</p>
                    <p className="text-[11px] text-slate-500">
                      Select your preferred display language across PharmaPulse.
                    </p>
                  </div>
                  <LanguageSelector variant="light" />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Date Format</p>
                    <p className="text-[11px] text-slate-500">
                      Choose how dates appear across reports and verification records.
                    </p>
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
                    <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 03/12/2026)</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 12/03/2026)</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD (e.g. 2026-12-03)</option>
                  </select>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Default Admin View</p>
                    <p className="text-[11px] text-slate-500">
                      Select your preferred starting area inside the Admin Panel.
                    </p>
                  </div>
                  <select
                    value={draftSettings.preferences.default_landing_tab}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, default_landing_tab: e.target.value },
                      }))
                    }
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                  >
                    <option value="dashboard">Admin Dashboard</option>
                    <option value="verification">Pharmacy Verification</option>
                    <option value="recalls">Medicine Recall Monitoring</option>
                    <option value="catalog">Central Medicine Catalog</option>
                  </select>
                </div>

                <label className="flex items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer hover:bg-slate-100/60 transition-colors">
                  <div>
                    <span className="font-bold text-xs text-navy-900 block">Compact Table Layout</span>
                    <span className="text-[11px] text-slate-500">
                      Display denser rows in administration tables for faster scanning.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(draftSettings.preferences.compact_tables)}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, compact_tables: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 shrink-0"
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

          {/* 5. ABOUT PHARMAPULSE */}
          {activeSection === 'about' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">About PharmaPulse</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Application overview and administrative support details.
                </p>
              </div>

              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4">
                <Logo size="lg" showText={true} textClass="text-navy-900" pulseColor="text-emerald-600" />
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  PharmaPulse is a healthcare supply and pharmacy oversight platform built to help administrators verify pharmacy licences, monitor medicine availability, manage emergency batch recalls, and reduce medicine expiry waste across the network.
                </p>
              </div>

              <div className="p-5 bg-white rounded-2xl border border-slate-200 space-y-2 text-xs">
                <h3 className="font-extrabold text-navy-900">Support &amp; Assistance</h3>
                <p className="text-slate-600">
                  For administrative assistance or regulatory inquiries, contact our support team:
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-4">
                  <span className="font-bold text-navy-900 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    support@pharmapulse.health
                  </span>
                  <Link
                    to="/support"
                    className="font-bold text-emerald-700 hover:text-emerald-800 underline"
                  >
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
