'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/context/ThemeContext';

const ORDER: ThemePreference[] = ['system', 'light', 'dark'];

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { preference, resolvedTheme, setTheme } = useTheme();

  const cycle = () => {
    const idx = ORDER.indexOf(preference);
    const next = ORDER[(idx + 1) % ORDER.length];
    setTheme(next);
  };

  const label =
    preference === 'system'
      ? `Theme: System (${resolvedTheme})`
      : preference === 'dark'
        ? 'Theme: Dark'
        : 'Theme: Light';

  return (
    <button
      type="button"
      onClick={cycle}
      title={label}
      aria-label={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300/60 bg-slate-100/80 text-slate-700 transition hover:border-sky-500 hover:text-sky-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-[#00E5FF]/50 dark:hover:text-[#00E5FF] ${className}`}
    >
      {preference === 'system' ? (
        <Monitor className="h-4 w-4" />
      ) : resolvedTheme === 'dark' ? (
        <Moon className="h-4 w-4" />
      ) : (
        <Sun className="h-4 w-4" />
      )}
    </button>
  );
}
