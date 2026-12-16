'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export default function NavLinks() {
  const { dict } = useLanguage();
  const [flags, setFlags] = useState({ experiences: true, stays: true });

  useEffect(() => {
    fetch('/api/public/flags')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setFlags({ experiences: d.experiences !== false, stays: d.stays !== false });
      })
      .catch(() => {});
  }, []);

  const links = [
    ...(flags.experiences ? [{ key: 'experiences', href: '/experiences', label: 'Experiences' }] : []),
    ...(flags.stays ? [{ key: 'stays', href: '/stays', label: 'Stays' }] : []),
    { key: 'destinations', href: '/destinations', label: dict?.navbar?.destinations || 'Destinations' },
    { key: 'blog', href: '/blog', label: dict?.navbar?.blog || 'Blog' },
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
