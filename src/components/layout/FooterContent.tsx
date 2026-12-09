'use client';

import Link from 'next/link';
import { Compass, ShieldCheck, Globe, Sparkles, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export function FooterBrandColumn() {
  const { dict } = useLanguage();
  return (
    <div className="sm:col-span-2 lg:col-span-2">
      <Link href="/" className="inline-flex items-center gap-2.5">
        <span className="text-2xl font-black uppercase tracking-[0.34em] text-white">TALAGO</span>
        <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308] shadow-lg shadow-[#EAB308]/40" />
      </Link>
      <p className="mt-5 max-w-md text-sm leading-7 text-slate-400">
        {dict.footer?.tagline ||
          'Discover and book curated experiences and stays worldwide with transparent pricing and flexible cancellation.'}
      </p>

      <div className="mt-6 space-y-2.5 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Globe className="h-3.5 w-3.5 text-[#00E5FF]" />
          <span>Global Experiences &amp; Verified Stays</span>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#FFD700]" />
          <span>Instant Confirmation &amp; Digital Vouchers</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>Flexible Cancellation &amp; 24/7 Support</span>
        </div>
      </div>
    </div>
  );
}

export default function FooterContent() {
  const { dict } = useLanguage();

  const FOOTER_SECTIONS = [
    {
      title: dict.footer?.experiences || 'Explore',
      icon: Compass,
      links: [
        { label: (dict.navbar as Record<string, string>)?.experiences || 'Experiences', href: '/experiences' },
        { label: (dict.navbar as Record<string, string>)?.stays || 'Stays', href: '/stays' },
        { label: dict.navbar?.destinations || 'Destinations', href: '/destinations' },
        { label: dict.navbar?.blog || 'Blog', href: '/blog' },
      ],
    },
    {
      title: dict.footer?.company || 'Company & Partners',
      icon: Globe,
      links: [
        { label: dict.navbar?.aboutUs || 'About', href: '/about' },
        { label: 'Become a partner', href: '/partners' },
        { label: 'Supplier Portal', href: '/supplier' },
        { label: 'Affiliate Program', href: '/affiliate' },
      ],
    },
    {
      title: dict.footer?.support || 'Support & Legal',
      icon: ShieldCheck,
      links: [
        { label: dict.footer?.contactUs || 'Support', href: '/support' },
        { label: dict.navbar?.faq || 'FAQ', href: '/faq' },
        { label: 'Terms', href: '/terms' },
        { label: dict.footer?.privacyPolicy || 'Privacy', href: '/privacy' },
        { label: dict.footer?.cancellationPolicy || 'Cancellation', href: '/cancellation' },
      ],
    },
  ];

  return (
    <>
      {FOOTER_SECTIONS.map((section) => {
        const Icon = section.icon;
        return (
          <div key={section.title}>
            <h4 className="mb-5 flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-[#00E5FF]">
              <Icon className="h-3.5 w-3.5" />
              {section.title}
            </h4>
            <ul className="space-y-3">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-slate-400 transition-colors hover:text-[#FFD700]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </>
  );
}
