import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export const PasswordInput = ({
  id,
  name = 'password',
  label = 'Password',
  value,
  onChange,
  placeholder = '••••••••',
  required = true,
  disabled = false,
  showIcon = true,
  className = '',
  autoComplete = 'current-password',
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const toggleVisibility = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setShowPassword((prev) => !prev);
  };

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id || name}
          className="block text-xs font-bold text-[#172B4D] dark:text-slate-100 uppercase tracking-wider mb-1.5"
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative rounded-xl shadow-2xs">
        {showIcon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 dark:text-slate-400">
            <Lock className="w-4 h-4" />
          </div>
        )}
        <input
          id={id || name}
          name={name}
          type={showPassword ? 'text' : 'password'}
          required={required}
          disabled={disabled}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={`block w-full ${
            showIcon ? 'pl-10' : 'pl-3.5'
          } pr-11 py-2.5 bg-white dark:bg-[#0B1220] border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm font-medium text-[#172B4D] dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#087F8C] focus:border-[#087F8C] transition-all disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={toggleVisibility}
          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-[#172B4D] dark:text-slate-400 dark:hover:text-white focus:outline-none transition-colors p-1"
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          title={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? (
            <EyeOff className="w-4 h-4 text-emerald-600 transition-transform active:scale-90" />
          ) : (
            <Eye className="w-4 h-4 hover:text-slate-600 transition-transform active:scale-90" />
          )}
        </button>
      </div>
    </div>
  );
};
