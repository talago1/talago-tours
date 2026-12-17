'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, Building2, Heart, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function MobileAppTabBar() {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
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
    { href: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
    {
      href: '/experiences',
      label: 'Experiences',
      icon: Compass,
      match: (p: string) => p.startsWith('/experiences') || p.startsWith('/tours'),
    },
    ...(staysEnabled
      ? [
          {
            href: '/stays',
            label: 'Stays',
            icon: Building2,
            match: (p: string) => p.startsWith('/stays'),
          },
        ]
      : []),
    {
      href: '/wishlist',
      label: 'Saved',
      icon: Heart,
      match: (p: string) => p.startsWith('/wishlist'),
    },
    {
      href: isAuthenticated ? '/account' : '/auth',
      label: 'Account',
      icon: User,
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
      className="fixed bottom-0 inset-x-0 z-[95] md:hidden border-t border-white/10 bg-[#070F1E]/95 backdrop-blur-xl px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.45)]"
    >
      <div className="flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`relative flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl transition-colors ${
                active ? 'text-[#00E5FF]' : 'text-slate-400 hover:text-white'
              }`}
            >
              {active && (
                <span className="absolute -top-1.5 h-0.5 w-6 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
              )}
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-bold tracking-wide">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
