import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  KeyRound
} from 'lucide-react';
import api from '../../api/client';
import { Logo } from '../../components/Logo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { PasswordInput } from '../../components/PasswordInput';
import {
  PasswordStrengthMeter,
  isPasswordStrong,
} from '../../components/PasswordStrengthMeter';
import { EmailOTPVerification } from '../../components/EmailOTPVerification';

export const ForgotPassword = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [verificationToken, setVerificationToken] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const passwordsMatch = newPassword && confirmPassword && newPassword === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!verificationToken) {
      setError('Please verify your email address with the 6-digit OTP code first.');
      return;
    }

    if (!isPasswordStrong(newPassword)) {
      setError('New password must meet all strong password requirements.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        email: email.trim().toLowerCase(),
        verification_token: verificationToken,
        new_password: newPassword,
      });

      setSuccess(true);
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Failed to reset password. Please request a new code.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#202938] flex flex-col justify-between pb-10 font-sans">
      {/* Top Header Bar */}
      <header className="bg-white border-b border-[#E5EAF0] px-4 sm:px-8 h-16 flex items-center justify-between">
        <Logo size="md" showText={true} textClass="text-[#172B4D]" pulseColor="text-[#087F8C]" isNavbarLogo={true} />
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 px-3.5 h-9 bg-white hover:bg-[#F7F9FC] text-[#172B4D] border border-[#E5EAF0] rounded-lg text-[13px] font-semibold transition-colors"
          >
            <span>Back to Login</span>
          </Link>
          <LanguageSelector />
        </div>
      </header>

      {/* Main Card */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md my-8 px-4">
        <div className="text-center mb-6">
          <div className="w-11 h-11 rounded-xl bg-[#DDF5EE] text-[#087F8C] border border-[#B5E8DD] flex items-center justify-center mx-auto mb-3">
            <KeyRound className="w-5 h-5" />
          </div>
          <h2 className="text-[26px] font-bold tracking-tight text-[#172B4D]">
            Reset Account Password
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-300">
            Verify your registered email with an OTP code to establish a secure new password.
          </p>
        </div>

        <div className="bg-white py-8 px-6 shadow-2xl rounded-3xl border border-slate-100 sm:px-10">
          {success ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-navy-900">Password Reset Complete!</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your PharmaPulse account password has been securely updated. You can now sign in with your new credentials.
              </p>
              <div className="pt-2">
                <Link
                  to="/login"
                  className="w-full inline-flex justify-center items-center gap-2 py-3 px-4 rounded-xl shadow-md text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all"
                >
                  <span>Sign In to Your Account</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Email Address Input */}
              <div>
                <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-1.5">
                  Registered Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative rounded-xl shadow-2xs">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    disabled={Boolean(verificationToken)}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              {/* OTP Verification Section */}
              <EmailOTPVerification
                email={email}
                purpose="password_reset"
                onVerified={(token) => setVerificationToken(token)}
              />

              {/* Password Fields appear after email is verified */}
              {verificationToken && (
                <div className="space-y-4 pt-3 border-t border-slate-100 animate-fadeIn">
                  <div>
                    <PasswordInput
                      id="newPassword"
                      name="newPassword"
                      label="New Strong Password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                    />
                    <PasswordStrengthMeter password={newPassword} />
                  </div>

                  <div>
                    <PasswordInput
                      id="confirmPassword"
                      name="confirmPassword"
                      label="Confirm New Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                    />
                    {confirmPassword && (
                      <p
                        className={`text-[11px] font-bold mt-1 flex items-center gap-1 ${
                          passwordsMatch ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {passwordsMatch ? '✓ Passwords match' : '✕ Passwords do not match'}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !passwordsMatch || !isPasswordStrong(newPassword)}
                    className="w-full mt-2 flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Reset Password Now</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Back to Login Link */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <Link
                  to="/login"
                  className="font-bold text-slate-500 hover:text-navy-900 transition-colors flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="font-bold text-emerald-700 hover:text-emerald-900 transition-colors"
                >
                  Register Account →
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-slate-400 py-2">
        <p>© 2026 PharmaPulse. All rights reserved.</p>
      </div>
    </div>
  );
};
