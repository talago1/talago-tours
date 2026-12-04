'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Compass, Home, Heart, ShoppingBag, Ticket, User } from 'lucide-react';
import { useTripCart } from '@/context/TripCartContext';

export default function MobileBottomNav() {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const vertical = searchParams?.get('vertical');
  const { count: cartCount, openCart } = useTripCart();

  // Hide on checkout & voucher flows so sticky CTAs never collide
  if (
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/tours/checkout') ||
    pathname.startsWith('/tours/voucher') ||
    pathname.startsWith('/tours/boarding-pass') ||
    /^\/tours\/[^/]+$/.test(pathname)
  ) {
    return null;
  }

  const tabs = [
    {
      label: 'Explore',
      href: '/tours',
      icon: Compass,
      active: pathname === '/' || (pathname === '/tours' && vertical !== 'STAY'),
    },
    {
      label: 'Stays',
      href: '/tours?vertical=STAY',
      icon: Home,
      active: pathname === '/tours' && vertical === 'STAY',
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
        <div className="grid grid-cols-6">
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
          <button
            type="button"
            onClick={openCart}
            className={`relative flex min-h-[44px] flex-col items-center justify-center py-2 text-[10px] font-bold whitespace-nowrap transition ${
              cartCount > 0 ? 'text-[#00E5FF]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <div className="relative">
              <ShoppingBag className="h-5 w-5 mb-0.5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#00E5FF] px-1 text-[9px] font-black text-[#070F1E]">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </div>
            <span>Cart</span>
          </button>
        </div>
      </nav>
    </>
  );
}
