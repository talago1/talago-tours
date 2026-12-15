import type { Metadata } from 'next';
import Link from 'next/link';
import { StayPropertyType, StayPurpose } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { parseSettingValue, DEFAULT_SETTINGS } from '@/lib/systemSettings';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { listPublishedStays } from '@/domains/stays/stayService';
import { formatMinorMoney } from '@/core/money/money';
import Hero from '@/components/landing/Hero';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Stays & Property Marketplace | TALAGO',
  description:
    'Find short-term stays, long-term rentals, apartments, villas, and properties for sale on TALAGO.',
  alternates: { canonical: '/stays' },
};

export default async function StaysPage({
  searchParams,
}: {
  searchParams?: { q?: string; purpose?: string; propertyType?: string; guests?: string };
}) {
  const enabled = await isFeatureEnabled('domain.stays');
  if (!enabled) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Stays &amp; Properties are currently unavailable
        </h1>
      </main>
    );
  }

  const [stays, bannerSetting] = await Promise.all([
    listPublishedStays({
      query: searchParams?.q,
      purpose: (searchParams?.purpose as StayPurpose) || undefined,
      propertyType: (searchParams?.propertyType as StayPropertyType) || undefined,
      guests: searchParams?.guests ? Number(searchParams.guests) : undefined,
    }),
    prisma.systemSetting.findUnique({ where: { key: 'banners' } }),
  ]);

  const bannerData = bannerSetting
    ? { ...DEFAULT_SETTINGS.banners, ...parseSettingValue<Record<string, any>>(bannerSetting.value, {}) }
    : DEFAULT_SETTINGS.banners;

  const activePurpose = searchParams?.purpose || '';

  return (
    <div className="min-h-screen bg-[#070F1E]">
      <Hero
        compact
        searchTarget="/stays"
        heroBackgroundMode={(bannerData as any).heroBackgroundMode || 'globe'}
        heroBackground={bannerData.heroBackground}
        heroBackgroundMobile={bannerData.heroBackgroundMobile}
        heroVideoUrl={(bannerData as any).heroVideoUrl}
        heroSlides={(bannerData as any).heroSlides}
        heroOverlayOpacity={bannerData.heroOverlayOpacity}
        globeAutoRotate={(bannerData as any).globeAutoRotate ?? true}
        globeRotationSpeed={(bannerData as any).globeRotationSpeed ?? 1}
        globeArcCount={(bannerData as any).globeArcCount ?? 12}
        globeDotColor={(bannerData as any).globeDotColor || '#00E5FF'}
        globeArcColor={(bannerData as any).globeArcColor || '#EAB308'}
        showHero={bannerData.showHero !== false}
        showHeroBackground={bannerData.showHeroBackground !== false}
        heroBadge="TALAGO STAYS & PROPERTIES"
        heroTitle="Find a Stay or Property"
        heroTagline="Short-term stays, long-term rentals, villas, hotels, and properties for sale."
        showHeroBadge={bannerData.showHeroBadge}
        showHeroTitle={bannerData.showHeroTitle}
        showHeroTagline={bannerData.showHeroTagline}
        showHeroDescription={false}
        showHeroTrust={false}
        showPrimaryBtn={false}
        showSecondaryBtn={false}
        showHeroSearch={bannerData.showHeroSearch !== false}
      />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <nav className="mb-8 flex flex-wrap gap-2">
          {[
            { label: 'All Stays', value: '' },
            { label: 'Short-Term Stays', value: 'SHORT_TERM_STAY' },
            { label: 'Long-Term Rentals', value: 'LONG_TERM_RENTAL' },
            { label: 'Properties for Sale', value: 'PROPERTY_FOR_SALE' },
          ].map((tab) => (
            <Link
              key={tab.label}
              href={tab.value ? `/stays?purpose=${tab.value}` : '/stays'}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                activePurpose === tab.value
                  ? 'bg-[#00E5FF] text-[#070F1E]'
                  : 'border border-white/15 text-slate-300 hover:border-[#00E5FF]/50 hover:text-white'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        {stays.length === 0 ? (
          <section className="rounded-2xl border border-white/10 bg-[#0B1528] p-12 text-center text-white">
            <h2 className="text-lg font-semibold">No stays yet</h2>
            <p className="mt-2 text-sm text-slate-400">
              Approved apartments, villas, rentals, and properties will appear here once published.
            </p>
          </section>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {stays.map((stay) => {
              const displayMinor =
                stay.purpose === 'PROPERTY_FOR_SALE'
                  ? stay.salePriceMinor
                  : stay.purpose === 'LONG_TERM_RENTAL'
                    ? stay.monthlyPriceMinor || stay.nightlyPriceMinor
                    : stay.nightlyPriceMinor;
              const unitLabel =
                stay.purpose === 'PROPERTY_FOR_SALE'
                  ? 'Sale'
                  : stay.purpose === 'LONG_TERM_RENTAL'
                    ? '/ month'
                    : '/ night';

              return (
                <Link
                  key={stay.id}
                  href={`/stays/${stay.slug}`}
                  className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0B1528] shadow-sm transition hover:border-[#00E5FF]/50"
                >
                  <div className="aspect-[16/10] w-full bg-[#0F1E36]">
                    {stay.coverImage && (
                      <img
                        src={stay.coverImage}
                        alt={stay.localized?.title || stay.slug}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#EAB308]">
                      {stay.propertyType} · {stay.destination?.name || stay.city?.name || stay.purpose}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-white">
                      {stay.localized?.title || stay.slug}
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {stay.bedrooms} bd · {stay.bathrooms} ba · Up to {stay.maxGuests} guests
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-sm">
                      <span className="text-xs text-slate-400">{unitLabel}</span>
                      <span className="font-bold text-white">
                        {displayMinor ? formatMinorMoney(BigInt(displayMinor), stay.currency) : 'Enquire'}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
