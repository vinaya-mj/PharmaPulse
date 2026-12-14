import React from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Official PharmaPulse Brand Presentation Component
 * Format: [ Circular PharmaPulse Icon ] PharmaPulse
 * 
 * Clean, borderless, transparent presentation inspired by modern tech brand headers (e.g. ChatGPT, Stripe).
 * - Desktop: 40-44px circular emblem with smooth shadow
 * - Mobile: 34-36px circular emblem
 * - Beside it: Bold, crisp "PharmaPulse" brand typography in navy/blue/teal
 */
export const Logo = ({
  size = 'md',
  showText = true,
  textClass = 'text-navy-950',
  pulseColor = 'text-emerald-600',
  subtitle = false,
  className = '',
  imgClassName = '',
  isNavbarLogo = false,
  variant = 'default', // 'default' | 'auth' | 'loading'
}) => {
  const { t } = useTranslation();

  // Size map for the icon container (compact, balanced, never oversized)
  const iconSizeMap = {
    xs: 'w-7 h-7 sm:w-8 sm:h-8',
    sm: 'w-8 h-8 sm:w-9 sm:h-9',
    md: 'w-9 h-9 sm:w-10 sm:h-10',
    lg: 'w-12 h-12 sm:w-14 sm:h-14',
    xl: 'w-16 h-16 sm:w-20 sm:h-20',
  };

  const textSizes = {
    xs: 'text-base',
    sm: 'text-lg',
    md: 'text-lg sm:text-xl',
    lg: 'text-xl sm:text-2xl',
    xl: 'text-2xl sm:text-3xl',
  };

  const animationClass =
    variant === 'loading'
      ? 'pp-logo-loading'
      : variant === 'auth'
      ? 'pp-logo-enter pp-logo-float'
      : 'pp-logo-enter';

  return (
    <div className={`inline-flex items-center gap-2.5 sm:gap-3 group select-none ${animationClass} ${className}`}>
      {/* PharmaPulse Brand Emblem (Rounded, object-contain, visible on light & dark surfaces) */}
      <div
        data-navbar-logo-icon={isNavbarLogo ? 'true' : undefined}
        className={`relative ${iconSizeMap[size] || iconSizeMap.md} rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-transparent p-0.5 ring-1 ring-sky-200/70 dark:ring-teal-400/30 shadow-sm shadow-sky-500/15 transition-all duration-300 ease-out group-hover:scale-105 group-hover:shadow-[0_4px_16px_rgba(2,132,199,0.28)] ${imgClassName}`}
      >
        <img
          src="/pharmapulse-icon.png?v=20261214a"
          alt="PharmaPulse Emblem"
          className="w-full h-full object-contain object-center select-none rounded-full"
          loading="eager"
          decoding="sync"
        />
      </div>

      {/* 2. Brand Name Typography: Pharma[Pulse] */}
      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-black tracking-tight ${textSizes[size] || textSizes.md} ${textClass} transition-colors group-hover:opacity-90`}
          >
            Pharma<span className={pulseColor}>Pulse</span>
          </span>
          {subtitle && (
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mt-0.5">
              Healthcare Logistics
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;
