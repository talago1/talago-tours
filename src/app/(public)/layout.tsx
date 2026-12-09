import type { Metadata } from 'next';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { AuthProvider } from '@/context/AuthContext';
import Navbar from '@/components/layout/Navbar';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import AffiliateTracker from '@/components/layout/AffiliateTracker';
import FooterContent, { FooterBrandColumn } from '@/components/layout/FooterContent';
import { getCompanyProfile } from '@/lib/companyProfile';

const LiveChatWidget = dynamic(() => import('@/components/layout/LiveChatWidget'), { ssr: false });

const getCachedSocialLinks = unstable_cache(
  async () => {
    let socialLinks: { instagram?: string; facebook?: string; tiktok?: string; telegram?: string; twitter?: string } = {};
    try {
      const contactSetting = await prisma.systemSetting.findUnique({ where: { key: 'contact' } });
      if (contactSetting?.value) {
        const parsed = JSON.parse(contactSetting.value);
        if (parsed?.socialLinks) {
          socialLinks = parsed.socialLinks;
        }
      }
    } catch {
      // fallback to empty
    }
    return socialLinks;
  },
  ['public-contact-social-links-v1'],
  { revalidate: 300, tags: ['settings'] }
);

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://talago-tours.com';

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  description:
    'Discover and book top-rated tours, activities, and experiences worldwide with instant confirmation and flexible cancellation. your destination, coastal, Nile Valley, and beyond.',
  keywords: [
    'TALAGO', 'tours and activities', 'book experiences', 'your destination tours',
    'coastal excursions', 'Destination City tours', 'Coastal City tours',
    'Capital City tours', 'Heritage City tours', 'desert safari', 'coastal diving',
    'travel experiences', 'tour booking platform',
  ],
  alternates: {
    canonical: baseUrl,
    languages: {
      'en': `${baseUrl}?lang=en`,
      'de': `${baseUrl}?lang=de`,
      'ru': `${baseUrl}?lang=ru`,
      'it': `${baseUrl}?lang=it`,
      'fr': `${baseUrl}?lang=fr`,
      'pl': `${baseUrl}?lang=pl`,
      'es': `${baseUrl}?lang=es`,
      'x-default': baseUrl,
    },
  },
  // openGraph / twitter are inherited from the root layout so the branded
  // site-wide OpenGraph image stays consistent across every public page.
};

export default async function PublicRouteLayout({ children }: { children: React.ReactNode }) {
  const [socialLinks, companyProfile] = await Promise.all([
    getCachedSocialLinks(),
    getCompanyProfile(),
  ]);
  const legalName =
    companyProfile?.identity?.legalName?.trim() ||
    companyProfile?.identity?.tradingName?.trim() ||
    '';
  const rawFounded = companyProfile?.identity?.incorporationDate?.trim() || '';
  const foundedMatch = rawFounded.match(/^(\d{4})/);
  const foundedYear = foundedMatch ? Number(foundedMatch[1]) : null;
  const currentYear = new Date().getFullYear();
  const copyrightText = legalName
    ? foundedYear && foundedYear < currentYear
      ? `© ${foundedYear}–${currentYear} ${legalName}`
      : `© ${currentYear} ${legalName}`
    : `© ${currentYear} Talago`;

  const validLinks = [
    { label: 'Instagram', href: socialLinks.instagram },
    { label: 'Facebook', href: socialLinks.facebook },
    { label: 'TikTok', href: socialLinks.tiktok },
    { label: 'Telegram', href: socialLinks.telegram },
  ].filter((l): l is { label: string; href: string } => typeof l.href === 'string' && l.href.trim().length > 0 && l.href.startsWith('http'));

  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col bg-[#070F1E] text-[#F8FAFC]">
        <Suspense fallback={null}>
          <AffiliateTracker />
        </Suspense>
        {/* ─── Sticky Glassmorphism Navbar ─── */}
        <Navbar />

        {/* ─── Main Content ─── */}
        <main className="flex-1">{children}</main>

        <Suspense fallback={null}>
          <MobileBottomNav />
        </Suspense>

        <LiveChatWidget />

        {/* ─── Premium Footer ─── */}
        <footer className="border-t border-white/[0.06] bg-gradient-to-b from-[#0B1528] to-[#070F1E]">

        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-10">
          {/* Top: Brand + Link Columns */}
          <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-5">
            {/* Brand Column (spans 2 cols) */}
            <FooterBrandColumn />

            <FooterContent />
          </div>

          {/* Bottom Bar */}
          <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/[0.06] pt-8 sm:flex-row">
            <p className="text-xs text-slate-500">
              {copyrightText}
            </p>
            {validLinks.length > 0 && (
              <div className="flex items-center gap-6">
                {validLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-slate-400 transition-colors hover:text-[#00E5FF]"
                    aria-label={link.label}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </footer>
    </div>
    </AuthProvider>
  );
}
