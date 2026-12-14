import React from 'react';
import { useTranslation } from 'react-i18next';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeToggleCard = () => {
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation();

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 space-y-3">
      <div>
        <p className="text-xs font-bold text-[#172B4D] dark:text-slate-100">
          {t('ui.appearance', 'Appearance Theme')}
        </p>
        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
          {t('ui.appearanceDesc', 'Switch between Light Mode and Dark Mode across all PharmaPulse panels.')}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5 max-w-sm">
        <button
          type="button"
          onClick={() => setTheme('light')}
          className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            theme === 'light'
              ? 'bg-[#087F8C] text-white border-[#087F8C] shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sun className="w-4 h-4" />
          <span>{t('ui.lightMode', 'Light Mode')}</span>
        </button>
        <button
          type="button"
          onClick={() => setTheme('dark')}
          className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            theme === 'dark'
              ? 'bg-[#087F8C] text-white border-[#087F8C] shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-600 hover:bg-slate-100'
          }`}
        >
          <Moon className="w-4 h-4" />
          <span>{t('ui.darkMode', 'Dark Mode')}</span>
        </button>
      </div>
    </div>
  );
};
