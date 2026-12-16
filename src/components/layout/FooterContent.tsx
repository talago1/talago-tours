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
        <span className="text-2xl font-black uppercase tracking-[0.34em] text-white">TALAGO</span>
        <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308] shadow-lg shadow-[#EAB308]/40" />
      </Link>
      <p className="mt-5 max-w-md text-sm leading-7 text-slate-400">
        {dict.footer?.tagline ||
          'Curated experiences, stays, and properties on one global marketplace.'}
      </p>

      {/* Global Platform Value Pillars */}
      <div className="mt-6 space-y-2.5 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Globe className="h-3.5 w-3.5 text-[#00E5FF]" />
          <span>Experiences, Stays &amp; Property Marketplace</span>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#FFD700]" />
          <span>Digital Booking Vouchers &amp; Account Portal</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>In-App Customer &amp; Partner Support</span>
        </div>
      </div>
    </div>
  );
}

export default function FooterContent() {
  const { dict } = useLanguage();
  const [staysEnabled, setStaysEnabled] = useState(true);

  useEffect(() => {
    fetch('/api/public/flags')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.stays === false) setStaysEnabled(false);
      })
      .catch(() => {});
  }, []);

  const FOOTER_SECTIONS = [
    {
      title: dict.footer?.experiences || 'Explore',
      icon: Compass,
      links: [
        { label: 'Experiences', href: '/experiences' },
        ...(staysEnabled ? [{ label: 'Stays & Properties', href: '/stays' }] : []),
        { label: dict.navbar?.destinations || 'Destinations', href: '/destinations' },
        { label: dict.navbar?.blog || 'Travel Journal', href: '/blog' },
        { label: dict.navbar?.faq || 'FAQ', href: '/faq' },
      ],
    },
    {
      title: dict.footer?.company || 'Platform & Partners',
      icon: Globe,
      links: [
        { label: dict.navbar?.aboutUs || 'About TALAGO', href: '/about' },
        { label: 'Supplier Portal', href: '/supplier' },
        { label: 'Affiliate Program', href: '/affiliate' },
        { label: dict.footer?.safetyPolicies || 'Safety & Standards', href: '/safety-policies' },
        { label: 'Help Center', href: '/support' },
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

