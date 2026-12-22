'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, User, Globe, LayoutDashboard, LogOut, ChevronDown, UserPlus, LogIn } from 'lucide-react';
import { useLanguage, type LanguageCode, languageLabels } from '@/context/LanguageContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useAuth } from '@/context/AuthContext';
import NavLinks from './NavLinks';
import NavActions from './NavActions';
import CustomerNotificationCenter from './CustomerNotificationCenter';
import ThemeToggle from '@/components/ui/ThemeToggle';

const LANGUAGES: { code: LanguageCode; label: string; native: string }[] = [
  { code: 'en', label: 'EN', native: 'English' },
  { code: 'ar', label: 'AR', native: 'العربية' },
  { code: 'de', label: 'DE', native: 'Deutsch' },
  { code: 'ru', label: 'RU', native: 'Русский' },
  { code: 'it', label: 'IT', native: 'Italiano' },
  { code: 'fr', label: 'FR', native: 'Français' },
  { code: 'pl', label: 'PL', native: 'Polski' },
  { code: 'es', label: 'ES', native: 'Español' },
  { code: 'uk', label: 'UA', native: 'Українська' },
];

export default function Navbar() {
  const { language, setLanguage, dict } = useLanguage();
  const { currency, setCurrency, symbols, supportedCurrencies } = useCurrency();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, signOut } = useAuth();
  const [mobileLangOpen, setMobileLangOpen] = useState(false);
  const [mobileCurrencyOpen, setMobileCurrencyOpen] = useState(false);

  const [staysEnabled, setStaysEnabled] = useState(true);

  useEffect(() => {
    fetch('/api/public/modules')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.stays === false) setStaysEnabled(false);
      })
      .catch(() => {});
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileLangOpen(false);
    setMobileCurrencyOpen(false);
  }, [pathname]);

  async function handleSignOut() {
    setMobileMenuOpen(false);
    await signOut();
    window.location.href = '/';
  }

  const activeEmail = user?.email || '';
  const activeName = user?.name || (activeEmail ? activeEmail.split('@')[0] : '');
  const userInitial = (activeName[0] || activeEmail[0] || 'T').toUpperCase();

  return (
    <header className="sticky top-0 z-[100] border-b border-slate-200/80 bg-white/85 backdrop-blur-xl shadow-sm dark:border-white/[0.06] dark:bg-[#070F1E]/85 dark:shadow-lg dark:shadow-black/10">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 lg:px-10">
        {/* Logo */}
        <Link href="/" className="group flex items-center gap-2.5 transition-all hover:opacity-90">
          <span className="text-2xl font-black uppercase tracking-[0.34em] text-slate-900 dark:text-white">TALAGO</span>
          <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308] shadow-lg shadow-[#EAB308]/40" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          <Link
            href="/"
            className="rounded-xl px-4 py-2 text-sm font-semibold tracking-wide text-slate-600 transition-all hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            {dict?.navbar?.home || 'Home'}
          </Link>
          <NavLinks />
          <NavActions />
        </nav>

        {/* Mobile Header Actions */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <CustomerNotificationCenter />
          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 transition-all hover:bg-slate-200 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white/95 backdrop-blur-2xl dark:border-white/[0.06] dark:bg-[#070F1E]/95 lg:hidden max-h-[calc(100vh-64px)] overflow-y-auto">
          <div className="flex flex-col gap-6 p-6">
            {/* Links */}
            <nav className="flex flex-col gap-1.5">
              <Link
                href="/"
                className="flex items-center rounded-xl px-4 py-3 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:text-sky-600 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-[#00E5FF]"
              >
                {dict?.navbar?.home || 'Home'}
              </Link>
              <Link
                href="/experiences"
                className="flex items-center rounded-xl px-4 py-3 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:text-sky-600 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-[#00E5FF]"
              >
                {language === 'ar' ? 'التجارب' : 'Experiences'}
              </Link>
              {staysEnabled && (
                <Link
                  href="/stays"
                  className="flex items-center rounded-xl px-4 py-3 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:text-amber-600 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-[#FFD700]"
                >
                  {language === 'ar' ? 'الإقامات' : 'Stays'}
                </Link>
              )}
              <Link
                href="/destinations"
                className="flex items-center rounded-xl px-4 py-3 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:text-sky-600 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-[#00E5FF]"
              >
                {dict.navbar.destinations || (language === 'ar' ? 'الوجهات' : 'Destinations')}
              </Link>
              <Link
                href="/blog"
                className="flex items-center rounded-xl px-4 py-3 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:text-sky-600 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-[#00E5FF]"
              >
                {dict.navbar.blog}
              </Link>
              <Link
                href="/about"
                className="flex items-center rounded-xl px-4 py-3 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:text-sky-600 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-[#00E5FF]"
              >
                {dict.navbar.aboutUs}
              </Link>
              <Link
                href="/faq"
                className="flex items-center rounded-xl px-4 py-3 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:text-sky-600 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-[#00E5FF]"
              >
                {dict.navbar.faq}
              </Link>
              <Link
                href="/support"
                className="flex items-center rounded-xl px-4 py-3 text-base font-bold text-slate-800 transition-all hover:bg-slate-100 hover:text-sky-600 dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-[#00E5FF]"
              >
                {dict.footer?.contactUs || 'Concierge & Support'}
              </Link>
            </nav>

            <div className="h-px bg-slate-200 dark:bg-white/10" />

            {/* Language Selector */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setMobileLangOpen(!mobileLangOpen)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm font-bold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                <span className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-sky-600 dark:text-[#00E5FF]" />
                  Language: {languageLabels[language]}
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${mobileLangOpen ? 'rotate-180' : ''}`} />
              </button>

              {mobileLangOpen && (
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 dark:border-white/5 dark:bg-[#0B1528]">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setLanguage(lang.code);
                        setMobileLangOpen(false);
                      }}
                      className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all ${
                        language === lang.code
                          ? 'bg-sky-500/15 text-sky-700 border border-sky-500/30 dark:bg-[#00E5FF]/10 dark:text-[#00E5FF] dark:border-[#00E5FF]/20'
                          : 'text-slate-600 border border-transparent hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
                      }`}
                    >
                      <span>{lang.label}</span>
                      <span className="text-[10px] text-slate-500 font-normal">({lang.native})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Currency Selector on Mobile */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setMobileCurrencyOpen(!mobileCurrencyOpen)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm font-bold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                <span className="flex items-center gap-2">
                  <span className="text-sky-600 dark:text-[#00E5FF] font-mono font-black">{symbols[currency]}</span>
                  Currency: <span className="text-slate-900 dark:text-white font-bold">{currency}</span>
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${mobileCurrencyOpen ? 'rotate-180' : ''}`} />
              </button>

              {mobileCurrencyOpen && (
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/5 bg-[#0B1528] p-2">
                  {supportedCurrencies.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setCurrency(c);
                        setMobileCurrencyOpen(false);
                      }}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition-all ${
                        currency === c
                          ? 'bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/20'
                          : 'text-slate-400 border border-transparent hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span>{c}</span>
                      <span className="font-mono text-[11px] text-slate-400">{symbols[c]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Auth Actions */}
            <div className="mt-2 border-t border-white/10 pt-5">
              {(isAuthenticated && user) ? (
                <div className="space-y-3">
                  {/* User Profile Card */}
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                    {user?.telegramPhotoUrl ? (
                      <img
                        src={user.telegramPhotoUrl}
                        alt={activeName}
                        className="h-10 w-10 rounded-full object-cover border border-[#00E5FF]/40"
                      />
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00E5FF] text-sm font-black text-[#070F1E]">
                        {userInitial}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-400">Signed in as</p>
                      <p className="truncate text-sm font-bold text-white">{activeName || activeEmail}</p>
                      {user?.telegramUsername && (
                        <p className="truncate text-xs text-[#00E5FF] font-mono">@{user.telegramUsername}</p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-2 gap-3">
                    <Link
                      href="/account"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#00E5FF] py-3 text-xs font-black uppercase text-[#070F1E] shadow-md shadow-[#00E5FF]/20"
                    >
                      <User className="h-4 w-4" />
                      {dict.navbar.account || 'Account'}
                    </Link>
                    <Link
                      href="/account?tab=bookings"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-3 text-xs font-bold text-white"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      {dict.navbar.myBookings || 'Bookings'}
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleSignOut();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/5 py-2.5 text-xs font-bold text-red-400"
                  >
                    <LogOut className="h-4 w-4" />
                    {dict.navbar.logout || 'Sign Out'}
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t border-white/10">
                  <Link
                    href="/auth"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#0284C7] py-3 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-lg shadow-[#00E5FF]/20 transition hover:scale-[1.02] active:scale-98"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{dict?.navbar?.signIn || 'Sign In'}</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
