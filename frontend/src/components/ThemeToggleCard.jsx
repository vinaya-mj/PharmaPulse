import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeToggleCard = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
      <div>
        <p className="text-xs font-bold text-navy-900">Appearance Theme</p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Switch between Light Mode and Dark Mode across all PharmaPulse panels. Your preference is saved automatically.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5 max-w-sm">
        <button
          type="button"
          onClick={() => setTheme('light')}
          className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            theme === 'light'
              ? 'bg-[#087F8C] text-white border-[#087F8C] shadow-xs'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Sun className="w-4 h-4" />
          <span>Light Mode</span>
        </button>
        <button
          type="button"
          onClick={() => setTheme('dark')}
          className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            theme === 'dark'
              ? 'bg-[#087F8C] text-white border-[#087F8C] shadow-xs'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Moon className="w-4 h-4" />
          <span>Dark Mode</span>
        </button>
      </div>
    </div>
  );
};
