'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';

export default function NavLinks() {
  const { dict, language } = useLanguage();
  const isAr = language === 'ar';
  const pathname = usePathname();
  const [staysEnabled, setStaysEnabled] = useState(true);

  useEffect(() => {
    fetch('/api/public/modules')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.stays === false) setStaysEnabled(false);
      })
      .catch(() => {});
  }, []);

  const links = [
    { key: 'experiences', href: '/experiences', label: dict?.navbar?.tours || (isAr ? 'التجارب' : 'Experiences') },
    ...(staysEnabled ? [{ key: 'stays', href: '/stays', label: isAr ? 'الإقامات' : 'Stays' }] : []),
    { key: 'destinations', href: '/destinations', label: dict?.navbar?.destinations || (isAr ? 'الوجهات' : 'Destinations') },
  ];

  return (
    <>
      {links.map((link) => {
        const isActive =
          pathname === link.href || (link.href !== '/' && pathname.startsWith(`${link.href}/`));
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-xl px-3.5 py-2 text-sm font-semibold tracking-wide transition-all ${
              isActive
                ? 'bg-sky-500/15 text-sky-700 border border-sky-500/30 dark:bg-[#00E5FF]/15 dark:text-[#00E5FF] dark:border-[#00E5FF]/30'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </>
  );
}
