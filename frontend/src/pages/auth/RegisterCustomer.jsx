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

  const passwordsMatch = form.password && confirmPassword && form.password === confirmPassword;
  const isStrong = isPasswordStrong(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!verificationToken) {
      setError('Please verify your email address with the 6-digit verification code first.');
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
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-slate-900 flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <Logo size="lg" variant="auth" showText={true} textClass="text-white" pulseColor="text-emerald-400" />
        <div className="flex items-center gap-3">
          <Link
            to="/login?panel=customer"
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-slate-200 border border-white/20 rounded-xl text-xs font-bold shadow-sm"
          >
            <span>Sign In</span>
          </Link>
          <LanguageSelector variant="dark" />
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md my-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/20 border border-blue-400/30 text-blue-200 rounded-full text-xs font-bold mb-3">
            <User className="w-3.5 h-3.5 text-blue-300" />
            <span>Customer Registration (No Drug Licence Required)</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Create Customer Account
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-300">
            Find medicines, check real-time stock at verified pharmacies, and reserve orders with PharmaPulse.
          </p>
        </div>

        <div className="bg-white py-8 px-6 shadow-2xl rounded-3xl border border-slate-100 sm:px-10">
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

          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  placeholder="Rahul Sharma"
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  disabled={Boolean(verificationToken)}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  placeholder="rahul@example.com"
                />
              </div>
            </div>

            {/* Email OTP Verification Section */}
            <EmailOTPVerification
              email={form.email}
              purpose="registration"
              onVerified={(token) => setVerificationToken(token)}
            />

            {/* Mobile Number */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                Mobile Number
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  placeholder="9876543210"
                />
              </div>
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
              disabled={loading || !verificationToken || !isStrong || !passwordsMatch}
              className="w-full mt-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 flex justify-center items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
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