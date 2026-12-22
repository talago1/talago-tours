'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, Compass, Building2, Heart, UserCheck, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

export default function MobileAppTabBar() {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const { language, dict } = useLanguage();
  const isAr = language === 'ar';
  const [staysEnabled, setStaysEnabled] = useState(true);

  useEffect(() => {
    fetch('/api/public/modules')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.stays === false) setStaysEnabled(false);
      })
      .catch(() => {});
  }, []);

  const tabs = [
    { href: '/', label: isAr ? 'اكتشف' : 'Discover', icon: Sparkles, match: (p: string) => p === '/' },
    {
      href: '/experiences',
      label: dict?.navbar?.tours || (isAr ? 'التجارب' : 'Experiences'),
      icon: Compass,
      match: (p: string) => p.startsWith('/experiences') || p.startsWith('/tours'),
    },
    ...(staysEnabled
      ? [
          {
            href: '/stays',
            label: isAr ? 'الإقامات' : 'Stays',
            icon: Building2,
            match: (p: string) => p.startsWith('/stays'),
          },
        ]
      : []),
    {
      href: '/wishlist',
      label: isAr ? 'المحفوظات' : 'Saved',
      icon: Heart,
      match: (p: string) => p.startsWith('/wishlist'),
    },
    {
      href: isAuthenticated ? '/account' : '/auth',
      label: dict?.navbar?.account || (isAr ? 'حسابي' : 'Account'),
      icon: isAuthenticated ? UserCheck : User,
      match: (p: string) => p.startsWith('/account') || p.startsWith('/auth'),
    },
  ];

  // Hide bottom tab bar during distraction-free checkout flows
  if (pathname.startsWith('/checkout') || pathname.startsWith('/tours/checkout')) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile app navigation"
      className="fixed bottom-0 inset-x-0 z-[95] md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-[#070F1E]/95 dark:shadow-[0_-8px_30px_rgba(0,0,0,0.45)]"
    >
      <div className="flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`group relative flex min-h-[46px] min-w-[58px] flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-2xl transition-all duration-300 active:scale-90 ${
                active
                  ? 'text-[#00E5FF]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {active && (
                <span className="absolute -top-1.5 h-1 w-7 rounded-full bg-gradient-to-r from-[#00E5FF] to-[#FFD700] shadow-[0_0_12px_#00E5FF]" />
              )}
              <span
                className={`flex h-7 w-10 items-center justify-center rounded-xl transition-all duration-300 ${
                  active
                    ? 'bg-[#00E5FF]/15 border border-[#00E5FF]/35 shadow-[0_0_14px_rgba(0,229,255,0.22)] -translate-y-0.5 scale-110'
                    : 'group-hover:bg-white/5'
                }`}
              >
                <Icon className={`h-4 w-4 transition-transform duration-300 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              </span>
              <span className={`text-[10px] font-extrabold tracking-wide transition-colors ${active ? 'text-[#00E5FF]' : ''}`}>
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
