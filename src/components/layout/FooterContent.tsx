'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Compass, MessageCircle, ShieldCheck, Globe, Sparkles, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export function FooterBrandColumn() {
  const { dict } = useLanguage();
  return (
    <div className="sm:col-span-2 lg:col-span-2">
      <Link href="/" className="inline-flex items-center gap-2.5">
        <span className="text-2xl font-black uppercase tracking-[0.34em] text-slate-900 dark:text-white">TALAGO</span>
        <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308] shadow-lg shadow-[#EAB308]/40" />
      </Link>
      <p className="mt-3 sm:mt-5 max-w-md text-xs sm:text-sm leading-6 sm:leading-7 text-slate-600 dark:text-slate-400">
        {dict.footer?.tagline ||
          'Discover and book top-rated tours, unique activities, and unforgettable experiences worldwide with instant confirmation and flexible cancellation.'}
      </p>

      {/* Global Platform Value Pillars (compact on mobile) */}
      <div className="hidden sm:block mt-6 space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <Globe className="h-3.5 w-3.5 text-sky-600 dark:text-[#00E5FF]" />
          <span>Curated Global Destinations &amp; Local Guides</span>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-[#FFD700]" />
          <span>Instant Digital Confirmation &amp; QR E-Tickets</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Flexible Cancellation &amp; 24/7 Concierge Support</span>
        </div>
      </div>
    </div>
  );
}

export default function FooterContent() {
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

  const FOOTER_SECTIONS = [
    {
      title: dict.footer?.experiences || 'Experiences',
      icon: Compass,
      links: [
        { label: 'All Experiences', href: '/experiences' },
        ...(staysEnabled ? [{ label: 'Stays & Properties', href: '/stays' }] : []),
        { label: dict.navbar?.destinations || 'Destinations', href: '/destinations' },
        { label: dict.catalog?.bestSeller || 'Top Rated', href: '/experiences?sort=rating_desc' },
        { label: dict.navbar?.blog || 'Travel Journal', href: '/blog' },
        { label: dict.navbar?.faq || 'FAQ', href: '/faq' },
      ],
    },
    {
      title: dict.footer?.company || 'Company',
      icon: Globe,
      links: [
        { label: dict.navbar?.aboutUs || 'About Us', href: '/about' },
        { label: dict.footer?.safetyPolicies || 'Safety & Standards', href: '/safety-policies' },
        { label: 'Concierge Help', href: '/concierge-help' },
        { label: dict.footer?.flexibleProtection || 'Flexible Protection', href: '/flexible-protection' },
      ],
    },
    {
      title: dict.footer?.support || 'Support & Legal',
      icon: ShieldCheck,
      links: [
        { label: dict.footer?.contactUs || 'Contact Concierge', href: '/support' },
        { label: dict.navbar?.myBookings || 'My Bookings & Tickets', href: '/account?tab=bookings' },
        { label: 'Terms of Service', href: '/terms' },
        { label: dict.footer?.bookingTerms || 'Booking Terms', href: '/booking-terms' },
        { label: dict.footer?.cancellationPolicy || dict.cancellationPage?.badge || 'Cancellation Policy', href: '/cancellation' },
        { label: dict.footer?.privacyPolicy || dict.privacyPage?.title || 'Privacy Policy', href: '/privacy' },
        { label: 'Payments & Pricing', href: '/payments-and-pricing' },
      ],
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-6 sm:contents">
      {FOOTER_SECTIONS.map((section) => {
        const Icon = section.icon;
        return (
          <div key={section.title}>
            <h4 className="mb-3 sm:mb-5 flex items-center gap-2 text-[11px] sm:text-xs font-black uppercase tracking-[0.18em] text-sky-600 dark:text-[#00E5FF]">
              <Icon className="h-3.5 w-3.5" />
              {section.title}
            </h4>
            <ul className="space-y-2 sm:space-y-3">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-xs sm:text-sm text-slate-600 transition-colors hover:text-amber-600 dark:text-slate-400 dark:hover:text-[#FFD700]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

