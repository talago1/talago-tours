'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Compass, Home, Heart, Ticket, User } from 'lucide-react';

export default function MobileBottomNav() {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();

  // Hide on checkout & voucher flows so sticky CTAs never collide
  if (
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/voucher') ||
    pathname.startsWith('/boarding-pass') ||
    /^\/(experiences|stays)\/[^/]+$/.test(pathname)
  ) {
    return null;
  }

  const tabs = [
    {
      label: 'Experiences',
      href: '/experiences',
      icon: Compass,
      active: pathname === '/' || pathname.startsWith('/experiences'),
    },
    {
      label: 'Stays',
      href: '/stays',
      icon: Home,
      active: pathname.startsWith('/stays'),
    },
    {
      label: 'Saved',
      href: '/wishlist',
      icon: Heart,
      active: pathname.startsWith('/wishlist'),
    },
    {
      label: 'Trips',
      href: '/account?tab=bookings',
      icon: Ticket,
      active: pathname === '/account' && searchParams?.get('tab') === 'bookings',
    },
    {
      label: 'Account',
      href: '/account',
      icon: User,
      active: pathname === '/account' && searchParams?.get('tab') !== 'bookings',
    },
  ];

  return (
    <>
      <div className="h-16 lg:hidden" />
      <nav
        aria-label="Mobile app navigation"
        className="fixed bottom-0 inset-x-0 z-50 border-t border-white/10 bg-[#070F1E]/95 backdrop-blur-xl lg:hidden"
      >
        <div className="grid grid-cols-5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.label}
                href={tab.href}
                className={`flex min-h-[44px] flex-col items-center justify-center py-2 text-[10px] font-bold whitespace-nowrap transition ${
                  tab.active ? 'text-[#00E5FF]' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 mb-0.5" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
