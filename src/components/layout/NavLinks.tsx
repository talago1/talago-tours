'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';

export default function NavLinks() {
  const { dict } = useLanguage();
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const activeVertical = searchParams?.get('vertical') || '';

  const links = [
    {
      label: (dict?.navbar as any)?.experiences || 'Experiences',
      href: '/tours?vertical=EXPERIENCE',
      active: pathname === '/tours' && (activeVertical === 'EXPERIENCE' || !activeVertical),
    },
    {
      label: (dict?.navbar as any)?.stays || 'Stays & Villas',
      href: '/tours?vertical=STAY',
      active: pathname === '/tours' && activeVertical === 'STAY',
    },
    {
      label: (dict?.navbar as any)?.transfers || 'Transfers',
      href: '/tours?vertical=TRANSFER',
      active: pathname === '/tours' && (activeVertical === 'TRANSFER' || activeVertical === 'SERVICE'),
    },
    {
      label: (dict?.navbar as any)?.destinations || 'Destinations',
      href: '/destinations',
      active: pathname.startsWith('/destinations'),
    },
    {
      label: (dict?.navbar as any)?.blog || 'Blog',
      href: '/blog',
      active: pathname.startsWith('/blog'),
    },
  ];

  return (
    <>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`rounded-xl px-3.5 py-2 text-sm font-semibold tracking-wide transition-all ${
            link.active
              ? 'bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/25'
              : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          {link.label}
        </Link>
      ))}
    </>
  );
}
