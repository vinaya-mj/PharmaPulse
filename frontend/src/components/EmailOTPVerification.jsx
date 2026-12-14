import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  ShieldCheck,
  Send,
  CheckCircle2,
  AlertCircle,
  Clock,
  RotateCw,
  Sparkles,
  Inbox
} from 'lucide-react';
import api from '../api/client';

export const EmailOTPVerification = ({
  email,
  purpose = 'registration',
  onVerified,
  disabled = false,
  label = 'Email Verification Required:',
  buttonText = 'Send Verification Code',
}) => {
  const [activePurpose, setActivePurpose] = useState(purpose);
  const [codeSent, setCodeSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [loadingSend, setLoadingSend] = useState(false);
  const [loadingVerify, setLoadingVerify] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);

  useEffect(() => {
    setActivePurpose(purpose);
  }, [purpose]);

  // Countdown timer for resend cooldown
  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  const validateEmail = (val) => {
    return String(val)
      .toLowerCase()
      .match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  };

  const handleSendOTP = async (customPurpose = activePurpose) => {
    setError('');
    setSuccessMsg('');
    setAlreadyRegistered(false);

    if (!email || !validateEmail(email)) {
      setError('Please enter a valid Gmail / email address first.');
      return;
    }

    setLoadingSend(true);
    try {
      const res = await api.post('/auth/send-otp', {
        email: email.trim().toLowerCase(),
        purpose: customPurpose,
      });

      setCodeSent(true);
      setCooldown(res.data.cooldown_seconds || 60);
      setSuccessMsg(
        res.data.message || `Verification code sent! Please check your Gmail Inbox or Spam folder.`
      );
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (err.response?.status === 409) {
        setAlreadyRegistered(true);
        setError(detail || 'This email is already registered. Please log in or reset your password.');
      } else {
        setError(detail || 'Failed to dispatch verification code. Please check SMTP settings.');
      }
    } finally {
      setLoadingSend(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!otp || otp.trim().length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setLoadingVerify(true);
    try {
      const res = await api.post('/auth/verify-otp', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        purpose: activePurpose,
      });

      setIsVerified(true);
      setSuccessMsg('Email verified successfully! You can now proceed.');
      if (onVerified) {
        onVerified(res.data.verification_token);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Invalid or expired verification code. Please try again.'
      );
    } finally {
      setLoadingVerify(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* If already verified */}
      {isVerified ? (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-800">
          <div className="flex items-center gap-2 truncate pr-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span className="font-bold truncate">
              Email Verified: <strong className="font-mono text-emerald-950">{email}</strong>
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-200/80 text-emerald-900 flex-shrink-0">
            Confirmed ✓
          </span>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Action Row: Send / Resend OTP */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
              {label}
            </span>
            <button
              type="button"
              disabled={disabled || loadingSend || cooldown > 0 || !email}
              onClick={() => handleSendOTP(activePurpose)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#172B4D] hover:bg-[#0F1E36] dark:bg-[#087F8C] dark:hover:bg-[#066671] text-white rounded-xl text-xs font-bold transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loadingSend ? (
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : cooldown > 0 ? (
                <>
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Resend in {cooldown}s</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{codeSent ? 'Resend Code' : buttonText}</span>
                </>
              )}
            </button>
          </div>

          {/* OTP Input Field when code sent */}
          {codeSent && (
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 animate-fadeIn">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold text-navy-900 uppercase tracking-wider">
                  Enter 6-Digit Verification Code
                </label>
                <span className="text-[10px] text-slate-400 font-medium">Expires in 5 mins</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleVerifyOTP(e);
                  }}
                  placeholder="123456"
                  className="w-36 px-3 py-2 bg-white border border-slate-300 rounded-xl text-center text-base font-mono font-black tracking-widest text-navy-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  disabled={loadingVerify || otp.length !== 6}
                  onClick={handleVerifyOTP}
                  className="flex-1 py-2 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {loadingVerify ? (
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Verify Code</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[10px] text-slate-500 leading-normal flex items-start gap-1">
                <Inbox className="w-3 h-3 text-slate-400 mt-0.5 flex-shrink-0" />
                <span>
                  Check your Gmail <strong>Inbox</strong> or <strong>Spam / Junk folder</strong>.
                </span>
              </p>
            </div>
          )}

          {/* Feedback Alerts */}
          {error && (
            <div className="p-2.5 bg-rose-50 text-rose-700 text-xs rounded-xl border border-rose-200 space-y-1">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{error}</span>
              </div>

              {alreadyRegistered && (
                <div className="pt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <Link
                    to="/login"
                    className="font-bold text-emerald-800 underline hover:text-emerald-950"
                  >
                    Go to Sign In →
                  </Link>
                  <span>•</span>
                  <Link
                    to="/forgot-password"
                    className="font-bold text-navy-900 underline hover:text-black"
                  >
                    Reset Password
                  </Link>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePurpose('reverification');
                      handleSendOTP('reverification');
                    }}
                    className="font-bold text-blue-700 underline hover:text-blue-900"
                  >
                    Resend Reverification OTP
                  </button>
                </div>
              )}
            </div>
          )}

          {successMsg && !isVerified && (
            <div className="p-2.5 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};