import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  User,
  Mail,
  Phone,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { PasswordInput } from '../../components/PasswordInput';
import {
  PasswordStrengthMeter,
  isPasswordStrong,
} from '../../components/PasswordStrengthMeter';
import { EmailOTPVerification } from '../../components/EmailOTPVerification';

export const RegisterCustomer = () => {
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verificationToken, setVerificationToken] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const passwordsMatch = form.password && confirmPassword && form.password === confirmPassword;
  const isStrong = isPasswordStrong(form.password);
  const cleanName = form.full_name.trim();
  const isNameValid =
    cleanName.length >= 2 &&
    !/^[\d\s\-_.]+$/.test(cleanName) &&
    /[A-Za-z\u00C0-\u024F\u0900-\u0D7F]/.test(cleanName);
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const isPhoneValid = /^[6-9]\d{9}$/.test(form.phone);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setError('');

    if (!isNameValid) {
      setError('Please enter a valid full name (at least 2 letters, not numbers only).');
      return;
    }

    if (!isEmailValid) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!verificationToken) {
      setError('Please verify your email address with the 6-digit verification code first.');
      return;
    }

    if (!isPhoneValid) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }

    if (!isStrong) {
      setError('Please create a strong password meeting all 5 security requirements.');
      return;
    }

    if (form.password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setLoading(true);
    try {
      await registerCustomer({
        ...form,
        email: form.email.trim().toLowerCase(),
        verification_token: verificationToken,
      });
      navigate('/login?registered=true');
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#202938] flex flex-col justify-between pb-10 font-sans">
      <header className="bg-white border-b border-[#E5EAF0] px-4 sm:px-8 h-16 flex items-center justify-between">
        <Logo size="md" showText={true} textClass="text-[#172B4D]" pulseColor="text-[#087F8C]" isNavbarLogo={true} />
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 px-3.5 h-9 bg-white hover:bg-[#F7F9FC] text-[#172B4D] border border-[#E5EAF0] rounded-lg text-[13px] font-semibold transition-colors"
          >
            <span>Sign In</span>
          </Link>
          <LanguageSelector />
        </div>
      </header>

      <div className="sm:mx-auto sm:w-full sm:max-w-md my-8 px-4">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#DDF5EE] border border-[#B5E8DD] text-[#066671] rounded-full text-xs font-semibold mb-3">
            <User className="w-3.5 h-3.5 text-[#087F8C]" />
            <span>Customer Registration (No Drug Licence Required)</span>
          </div>
          <h2 className="text-[26px] font-bold tracking-tight text-[#172B4D]">
            Create Customer Account
          </h2>
          <p className="mt-1.5 text-[13px] text-[#697586]">
            Find medicines, check real-time stock at verified pharmacies, and reserve orders with PharmaPulse.
          </p>
        </div>

        <div className="bg-white py-7 px-6 shadow-[0_2px_12px_rgba(23,43,77,0.05)] rounded-2xl border border-[#E5EAF0] sm:px-8">
          <div className="mb-4 p-3 bg-blue-50/70 border border-blue-100 rounded-2xl text-[11px] text-blue-900 flex items-center justify-between gap-2">
            <span>Ordinary patients & public only need personal contact details.</span>
            <span className="font-bold text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-md flex-shrink-0">
              No Licence Needed
            </span>
          </div>

          {error && (
            <div className="mb-4 p-3.5 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form noValidate className="space-y-4" onSubmit={handleSubmit}>
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-[#172B4D] dark:text-slate-100 uppercase tracking-wider mb-1.5">
                FULL NAME <span className="text-rose-500">*</span>
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 dark:text-slate-400 pointer-events-none">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  onBlur={() => setForm((prev) => ({ ...prev, full_name: prev.full_name.trim() }))}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-[#0B1220] border border-slate-300 dark:border-slate-600 rounded-xl text-sm font-medium text-[#172B4D] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#087F8C] focus:border-[#087F8C] transition-all"
                  placeholder="Enter your full name"
                />
              </div>
              {(submitted || form.full_name.trim().length > 0) && !isNameValid && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">
                    Please enter a valid personal name (letters required, cannot be numbers only).
                  </p>
                )}
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-[#172B4D] dark:text-slate-100 uppercase tracking-wider mb-1.5">
                EMAIL ADDRESS <span className="text-rose-500">*</span>
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 dark:text-slate-400 pointer-events-none">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  disabled={Boolean(verificationToken)}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value.trimStart() })}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-[#0B1220] border border-slate-300 dark:border-slate-600 rounded-xl text-sm font-medium text-[#172B4D] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#087F8C] focus:border-[#087F8C] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  placeholder="abc@gmail.com"
                />
              </div>
              {(submitted || form.email.trim().length > 0) && !isEmailValid && (
                <p className="text-[11px] font-semibold text-rose-600 mt-1">
                  Please enter a valid email address (any legitimate email provider is supported).
                </p>
              )}
            </div>

            {/* Email OTP Verification Section */}
            <EmailOTPVerification
              email={form.email}
              purpose="registration"
              onVerified={(token) => setVerificationToken(token)}
            />

            {/* Mobile Number */}
            <div>
              <label className="block text-xs font-bold text-[#172B4D] dark:text-slate-100 uppercase tracking-wider mb-1.5">
                MOBILE NUMBER <span className="text-rose-500">*</span>
              </label>
              <div className="flex rounded-xl overflow-hidden border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0B1220] focus-within:ring-2 focus-within:ring-[#087F8C] focus-within:border-[#087F8C] transition-all">
                <div className="inline-flex items-center gap-1.5 px-3.5 bg-slate-100 dark:bg-slate-800 border-r border-slate-300 dark:border-slate-600 text-xs font-bold text-[#172B4D] dark:text-slate-100 select-none shrink-0">
                  <Phone className="w-3.5 h-3.5 text-[#087F8C]" />
                  <span>+91</span>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setForm({ ...form, phone: digits });
                  }}
                  className="w-full px-3.5 py-2.5 bg-transparent text-sm font-medium text-[#172B4D] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                  placeholder="eg : 9876543210"
                />
              </div>
              {(submitted || form.phone.length > 0) && !isPhoneValid && (
                <p className="text-[11px] font-semibold text-rose-600 mt-1">
                  Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.
                </p>
              )}
            </div>

            {/* Password with Eye Show/Hide Toggle & Live Strength Meter */}
            <div>
              <PasswordInput
                id="customerPassword"
                name="password"
                label="Create Strong Password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
              />
              <PasswordStrengthMeter password={form.password} />
            </div>

            {/* Confirm Password with Eye Show/Hide Toggle */}
            <div>
              <PasswordInput
                id="customerConfirmPassword"
                name="confirmPassword"
                label="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
              />
              {confirmPassword && (
                <p
                  className={`text-[11px] font-bold mt-1.5 flex items-center gap-1 ${
                    passwordsMatch ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {passwordsMatch ? '✓ Passwords match' : '✕ Passwords do not match'}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-[#087F8C] hover:bg-[#066B76] focus:outline-none focus:ring-2 focus:ring-[#087F8C] flex justify-center items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col items-center gap-2 text-center text-xs text-slate-500 font-medium">
            <div>
              Already have an account?{' '}
              <Link to="/login" className="text-emerald-700 hover:text-emerald-900 font-bold">
                Sign In
              </Link>
            </div>
            <div className="pt-2 text-[11px] text-slate-400">
              Are you a licensed chemist or store owner?{' '}
              <Link to="/register/pharmacy" className="text-blue-600 hover:text-blue-800 font-bold underline">
                Register as Pharmacy Store (Drug Licence required) →
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-slate-400 py-2">
        <p>© 2026 PharmaPulse. All rights reserved.</p>
      </div>
    </div>
  );
};