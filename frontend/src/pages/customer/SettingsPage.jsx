import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  User,
  Lock,
  Bell,
  Sliders,
  Shield,
  CheckCircle2,
  AlertCircle,
  Save,
  LogOut,
  Mail,
  Phone,
  MapPin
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
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'security', label: 'Security', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'preferences', label: 'Preferences', icon: Sliders },
  { id: 'privacy', label: 'Privacy', icon: Shield },
];

const DEFAULT_CUSTOMER_SETTINGS = {
  notifications: {
    medicine_availability: true,
    prescription_updates: true,
    recall_alerts: true,
    account_notifications: true,
  },
  preferences: {
    language: 'en',
    location_city: 'Bengaluru',
    search_radius_km: 10,
    date_format: 'DD/MM/YYYY',
    in_app_alerts: true,
    sms_alerts: false,
  },
  privacy: {
    profile_visibility: 'private',
    share_location_for_search: true,
    deletion_requested: false,
    deletion_requested_at: null,
  },
  security: {
    session_timeout_minutes: 60,
  },
};

export const SettingsPage = () => {
  const { user, refreshUser, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('profile');
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // A. Profile State
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // B. Security / Password State
  const [verificationToken, setVerificationToken] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

  // C, D, E. Persisted Customer Settings
  const [savedSettings, setSavedSettings] = useState(DEFAULT_CUSTOMER_SETTINGS);
  const [draftSettings, setDraftSettings] = useState(DEFAULT_CUSTOMER_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);
  const [requestingDeletion, setRequestingDeletion] = useState(false);

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoadingSettings(true);
      try {
        const res = await api.get('/customer/settings');
        if (!active) return;
        const loaded = {
          notifications: { ...DEFAULT_CUSTOMER_SETTINGS.notifications, ...(res.data?.notifications || {}) },
          preferences: { ...DEFAULT_CUSTOMER_SETTINGS.preferences, ...(res.data?.preferences || {}) },
          privacy: { ...DEFAULT_CUSTOMER_SETTINGS.privacy, ...(res.data?.privacy || {}) },
          security: { ...DEFAULT_CUSTOMER_SETTINGS.security, ...(res.data?.security || {}) },
        };
        setSavedSettings(loaded);
        setDraftSettings(loaded);
        if (loaded.preferences.language && loaded.preferences.language !== i18n.language) {
          i18n.changeLanguage(loaded.preferences.language);
        }
      } catch (err) {
        console.error('Failed to load customer settings:', err);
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

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 2) {
      showBanner('error', 'Name must be at least 2 characters.');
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
      showBanner('success', 'Your profile details have been updated.');
    } catch (err) {
      showBanner('error', err.response?.data?.detail || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelProfile = () => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone || '');
    setStatusMsg({ type: '', text: '' });
  };

  const handleSaveSettings = async (e, label) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMsg({ type: '', text: '' });
    try {
      const payload = {
        notifications: draftSettings.notifications,
        preferences: {
          ...draftSettings.preferences,
          language: i18n.language || draftSettings.preferences.language || 'en',
        },
        privacy: {
          profile_visibility: draftSettings.privacy.profile_visibility,
          share_location_for_search: draftSettings.privacy.share_location_for_search,
        },
        security: draftSettings.security,
      };
      const res = await api.put('/customer/settings', payload);
      const updated = {
        notifications: { ...DEFAULT_CUSTOMER_SETTINGS.notifications, ...(res.data?.notifications || {}) },
        preferences: { ...DEFAULT_CUSTOMER_SETTINGS.preferences, ...(res.data?.preferences || {}) },
        privacy: { ...DEFAULT_CUSTOMER_SETTINGS.privacy, ...(res.data?.privacy || {}) },
        security: { ...DEFAULT_CUSTOMER_SETTINGS.security, ...(res.data?.security || {}) },
      };
      setSavedSettings(updated);
      setDraftSettings(updated);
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
      showBanner('success', 'Password updated successfully.');
    } catch (err) {
      showBanner('error', err.response?.data?.detail || 'Failed to update password. Please verify your current password.');
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  const handleRequestDeletion = async () => {
    setRequestingDeletion(true);
    setStatusMsg({ type: '', text: '' });
    try {
      const res = await api.post('/customer/account-deletion-request');
      setDraftSettings((prev) => ({
        ...prev,
        privacy: {
          ...prev.privacy,
          deletion_requested: true,
          deletion_requested_at: res.data?.deletion_requested_at,
        },
      }));
      setSavedSettings((prev) => ({
        ...prev,
        privacy: {
          ...prev.privacy,
          deletion_requested: true,
          deletion_requested_at: res.data?.deletion_requested_at,
        },
      }));
      showBanner('success', 'Your account deletion request has been recorded for review.');
    } catch (err) {
      showBanner('error', err.response?.data?.detail || 'Could not submit account deletion request.');
    } finally {
      setRequestingDeletion(false);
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
          {t('menu.settings', 'Settings')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage your profile, account security, medicine notifications, display preferences, and privacy.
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
          {/* A. MY PROFILE */}
          {activeSection === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="pb-4 border-b border-slate-100 flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-xl shadow-md">
                  {(user?.full_name || 'C').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-black text-navy-900">My Profile</h2>
                  <p className="text-xs text-slate-500">Update your personal contact details.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-navy-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Email Address</label>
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
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Phone Number</label>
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
                  <label className="block text-xs font-bold text-navy-900 mb-1.5">Account Type</label>
                  <input
                    type="text"
                    disabled
                    value="Customer Account"
                    className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCancelProfile}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          )}

          {/* B. SECURITY */}
          {activeSection === 'security' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Security</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Change your password and manage your active session.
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
                      id="customerCurrentPassword"
                      name="currentPassword"
                      label="Current Password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      disabled={!verificationToken || isSubmittingPassword}
                    />
                    <PasswordInput
                      id="customerNewPassword"
                      name="newPassword"
                      label="New Password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password"
                      disabled={!verificationToken || isSubmittingPassword}
                    />
                    <PasswordInput
                      id="customerConfirmPassword"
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
                onSubmit={(e) => handleSaveSettings(e, 'Security settings')}
                className="pt-5 border-t border-slate-100 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Session Timeout Preference</p>
                    <p className="text-[11px] text-slate-500">Choose how long your session remains active when idle.</p>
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

          {/* C. NOTIFICATIONS */}
          {activeSection === 'notifications' && (
            <form onSubmit={(e) => handleSaveSettings(e, 'Notification settings')} className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Notifications</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose which medicine and account alerts you want to receive.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    key: 'medicine_availability',
                    title: 'Medicine Availability Alerts',
                    desc: 'Receive alerts when out-of-stock medicines you subscribed to are restocked nearby.',
                  },
                  {
                    key: 'prescription_updates',
                    title: 'Prescription Request Updates',
                    desc: 'Notifications when pharmacies accept, prepare, or update your pickup holds.',
                  },
                  {
                    key: 'recall_alerts',
                    title: 'Important Medicine Recall Alerts',
                    desc: 'Safety notices if a medicine batch you searched or reserved is recalled.',
                  },
                  {
                    key: 'account_notifications',
                    title: 'Account Notifications',
                    desc: 'Password changes, security updates, and important account notices.',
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

          {/* D. PREFERENCES */}
          {activeSection === 'preferences' && (
            <form onSubmit={(e) => handleSaveSettings(e, 'Preferences')} className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Preferences</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customize your language, search location, date format, and alert delivery channels.
                </p>
              </div>

              <div className="space-y-4">
                <ThemeToggleCard />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Language</p>
                    <p className="text-[11px] text-slate-500">Choose your preferred display language.</p>
                  </div>
                  <LanguageSelector variant="light" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5">
                    <label className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Preferred City / Area</span>
                    </label>
                    <input
                      type="text"
                      value={draftSettings.preferences.location_city}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          preferences: { ...prev.preferences, location_city: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-navy-900"
                    />
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5">
                    <label className="text-xs font-bold text-navy-900 block">Default Search Radius</label>
                    <select
                      value={draftSettings.preferences.search_radius_km}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          preferences: { ...prev.preferences, search_radius_km: Number(e.target.value) },
                        }))
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                    >
                      <option value={5}>Within 5 km</option>
                      <option value={10}>Within 10 km</option>
                      <option value={25}>Within 25 km</option>
                      <option value={50}>Within 50 km</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Date Format</p>
                    <p className="text-[11px] text-slate-500">Select how dates appear in your request history.</p>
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
                    <span className="font-bold text-xs text-navy-900 block">In-App Notification Badges</span>
                    <span className="text-[11px] text-slate-500">Show unread alert counts in the top bar.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(draftSettings.preferences.in_app_alerts)}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, in_app_alerts: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer">
                  <div>
                    <span className="font-bold text-xs text-navy-900 block">SMS Pickup Reminders</span>
                    <span className="text-[11px] text-slate-500">Receive text reminders when medicines are ready for pickup.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(draftSettings.preferences.sms_alerts)}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        preferences: { ...prev.preferences, sms_alerts: e.target.checked },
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

          {/* E. PRIVACY */}
          {activeSection === 'privacy' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-lg font-black text-navy-900">Privacy</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Control your profile visibility, location sharing, and account data preferences.
                </p>
              </div>

              <form onSubmit={(e) => handleSaveSettings(e, 'Privacy settings')} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <p className="text-xs font-bold text-navy-900">Profile Visibility</p>
                    <p className="text-[11px] text-slate-500">
                      Control who can view your contact details during medicine pickup holds.
                    </p>
                  </div>
                  <select
                    value={draftSettings.privacy.profile_visibility}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        privacy: { ...prev.privacy, profile_visibility: e.target.value },
                      }))
                    }
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-navy-900"
                  >
                    <option value="private">Private (Only on Active Hold)</option>
                    <option value="pharmacies_only">Verified Pharmacies Only</option>
                  </select>
                </div>

                <label className="flex items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 cursor-pointer">
                  <div>
                    <span className="font-bold text-xs text-navy-900 block">Use Location for Nearby Pharmacy Search</span>
                    <span className="text-[11px] text-slate-500">
                      Allow PharmaPulse to sort nearby pharmacies by distance when searching.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(draftSettings.privacy.share_location_for_search)}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        privacy: { ...prev.privacy, share_location_for_search: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                </label>

                <div className="pt-2 flex items-center justify-end gap-3">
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
              </form>

              {/* Account Data & Deletion Request */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-xs font-extrabold text-navy-900">Account Data &amp; Deletion</h3>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Uploaded prescriptions in the Prescription Analyzer are processed temporarily and never stored permanently. If you wish to close your customer account, you can submit a deletion request below.
                </p>
                {draftSettings.privacy.deletion_requested ? (
                  <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-xl inline-block">
                    Account deletion request submitted for review.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleRequestDeletion}
                    disabled={requestingDeletion}
                    className="px-4 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {requestingDeletion ? 'Submitting Request...' : 'Request Account Deletion'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
