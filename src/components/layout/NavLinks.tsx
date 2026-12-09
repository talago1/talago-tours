'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';

export default function NavLinks() {
  const { dict } = useLanguage();
  const pathname = usePathname() || '/';

  const links = [
    {
      label: (dict?.navbar as Record<string, string>)?.experiences || 'Experiences',
      href: '/experiences',
      active: pathname.startsWith('/experiences'),
    },
    {
      label: (dict?.navbar as Record<string, string>)?.stays || 'Stays',
      href: '/stays',
      active: pathname.startsWith('/stays'),
    },
    {
      label: 'Become a partner',
      href: '/partners',
      active: pathname.startsWith('/partners'),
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
