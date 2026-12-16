'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export default function NavLinks() {
  const { dict } = useLanguage();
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
    { key: 'experiences', href: '/experiences', label: 'Experiences' },
    ...(staysEnabled ? [{ key: 'stays', href: '/stays', label: 'Stays' }] : []),
    { key: 'destinations', href: '/experiences#destinations', label: dict?.navbar?.destinations || 'Destinations' },
    { key: 'blog', href: '/blog', label: dict?.navbar?.blog || 'Blog' },
    { key: 'aboutUs', href: '/about', label: dict?.navbar?.aboutUs || 'About Us' },
    { key: 'faq', href: '/faq', label: dict?.navbar?.faq || 'FAQ' },
  ];

  return (
    <>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="rounded-xl px-3.5 py-2 text-sm font-semibold tracking-wide text-slate-300 transition-all hover:bg-white/[0.06] hover:text-white"
        >
          {link.label}
        </Link>
      ))}
    </>
  );
}
