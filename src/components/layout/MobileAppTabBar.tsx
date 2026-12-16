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

  return (
    <nav
      aria-label="Mobile app navigation"
      className="fixed bottom-0 inset-x-0 z-[95] md:hidden border-t border-white/10 bg-[#070F1E]/95 backdrop-blur-xl px-2 py-1.5"
    >
      <div className="flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${
                active ? 'text-[#00E5FF]' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-bold tracking-wide">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
