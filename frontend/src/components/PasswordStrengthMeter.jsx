import React from 'react';
import { Check, X, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';

export const getPasswordCriteria = (password = '') => {
  return {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
};

export const getPasswordStrength = (password = '') => {
  if (!password) return { score: 0, label: '', color: 'slate' };
  const criteria = getPasswordCriteria(password);
  const metCount = Object.values(criteria).filter(Boolean).length;

  if (metCount <= 2) {
    return { score: 1, label: 'Weak', color: 'rose', percent: 33 };
  } else if (metCount <= 4) {
    return { score: 2, label: 'Medium', color: 'amber', percent: 66 };
  } else {
    return { score: 3, label: 'Strong', color: 'emerald', percent: 100 };
  }
};

export const isPasswordStrong = (password = '') => {
  const criteria = getPasswordCriteria(password);
  return Object.values(criteria).every(Boolean);
};

export const PasswordStrengthMeter = ({ password = '', showDetails = true }) => {
  if (!password) return null;

  const criteria = getPasswordCriteria(password);
  const strength = getPasswordStrength(password);

  const getBarColor = (level) => {
    if (strength.score < level) return 'bg-slate-200';
    if (strength.label === 'Weak') return 'bg-rose-500';
    if (strength.label === 'Medium') return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  const getTextColor = () => {
    if (strength.label === 'Weak') return 'text-rose-600';
    if (strength.label === 'Medium') return 'text-amber-600';
    return 'text-emerald-600';
  };

  return (
    <div className="mt-2 space-y-2">
      {/* Visual Progress Bar & Label */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
          {strength.score === 3 ? (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
          )}
          Password Strength:
        </span>
        <span className={`text-[11px] font-extrabold uppercase tracking-wider ${getTextColor()}`}>
          {strength.label}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 h-1.5 w-full">
        <div className={`rounded-full transition-all duration-300 ${getBarColor(1)}`} />
        <div className={`rounded-full transition-all duration-300 ${getBarColor(2)}`} />
        <div className={`rounded-full transition-all duration-300 ${getBarColor(3)}`} />
      </div>

      {/* Criteria Checklist */}
      {showDetails && (
        <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <div className="flex items-center gap-1.5">
              {criteria.minLength ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              ) : (
                <X className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" />
              )}
              <span className={criteria.minLength ? 'text-[#172B4D] dark:text-emerald-300 font-semibold' : 'text-slate-600 dark:text-slate-400'}>
                8+ Characters
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {criteria.hasUpper ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              ) : (
                <X className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" />
              )}
              <span className={criteria.hasUpper ? 'text-[#172B4D] dark:text-emerald-300 font-semibold' : 'text-slate-600 dark:text-slate-400'}>
                Uppercase letter (A-Z)
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {criteria.hasLower ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              ) : (
                <X className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" />
              )}
              <span className={criteria.hasLower ? 'text-[#172B4D] dark:text-emerald-300 font-semibold' : 'text-slate-600 dark:text-slate-400'}>
                Lowercase letter (a-z)
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {criteria.hasNumber ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              ) : (
                <X className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" />
              )}
              <span className={criteria.hasNumber ? 'text-[#172B4D] dark:text-emerald-300 font-semibold' : 'text-slate-600 dark:text-slate-400'}>
                Number (0-9)
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:col-span-2">
              {criteria.hasSpecial ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              ) : (
                <X className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 flex-shrink-0" />
              )}
              <span className={criteria.hasSpecial ? 'text-[#172B4D] dark:text-emerald-300 font-semibold' : 'text-slate-600 dark:text-slate-400'}>
                Special character (!@#$%^&amp;*...)
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
