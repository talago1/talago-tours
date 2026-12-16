import type { Metadata } from 'next';
import Link from 'next/link';
import { StayPropertyType, StayPurpose } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { isStaysModuleEnabled, listPublishedStays } from '@/domains/stays/stayService';
import { formatMinorMoney } from '@/core/money/money';
import { parseSettingValue } from '@/lib/systemSettings';
import { DEFAULT_SYSTEM_SETTINGS, type SystemSettings } from '@/types/settings';
import PageHero from '@/components/public/PageHero';
import { MapPin, BedDouble, Users } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Stays & Property Marketplace | TALAGO',
  description: 'Short-term stays, long-term rentals, villas, hotels, and properties for sale on TALAGO.',
  alternates: { canonical: '/stays' },
};

const COUNTRY_NAMES: Record<string, string> = { EG: 'Egypt', TR: 'Turkey' };

export default async function StaysPage({
  searchParams,
}: {
  searchParams?: { q?: string; purpose?: string; propertyType?: string; destination?: string };
}) {
  if (!(await isStaysModuleEnabled())) {
    return (
      <main className="min-h-[60vh] bg-[#070F1E] px-4 py-24 text-center text-white">
        <h1 className="text-2xl font-black">Stays &amp; Properties are currently disabled</h1>
      </main>
    );
  }

  const [stays, destinations, bannerSetting] = await Promise.all([
    listPublishedStays({
      query: searchParams?.q,
      purpose: (searchParams?.purpose as StayPurpose) || undefined,
      propertyType: (searchParams?.propertyType as StayPropertyType) || undefined,
      destinationSlug: searchParams?.destination || undefined,
    }),
    prisma.destination.findMany({
      where: { isVisible: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, countryCode: true },
    }),
    prisma.systemSetting.findUnique({ where: { key: 'banners' } }),
  ]);

  const bannerData = bannerSetting
    ? parseSettingValue<SystemSettings['banners']>(bannerSetting.value, DEFAULT_SYSTEM_SETTINGS.banners)
    : DEFAULT_SYSTEM_SETTINGS.banners;

  const activePurpose = searchParams?.purpose || '';
  const activeDest = searchParams?.destination || '';

  return (
    <main className="min-h-screen bg-[#070F1E] text-white">
      <PageHero
        badge="TALAGO Stays & Properties"
        title="Stays, Rentals & Properties"
        description="Handpicked hotels, luxury villas, long-term apartments, and properties for sale."
        searchAction="/stays"
        searchParamName="q"
        initialQuery={searchParams?.q || ''}
        searchPlaceholder="Search hotels, villas, apartments, cities..."
        totalLabel={`${stays.length} Available`}
        banners={bannerData}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8 space-y-5 border-b border-white/10 pb-6">

          <div className="flex flex-wrap gap-2">
            {[
              { label: 'All Stays', value: '' },
              { label: 'Short-Term Stays', value: 'SHORT_TERM_STAY' },
              { label: 'Long-Term Rentals', value: 'LONG_TERM_RENTAL' },
              { label: 'Properties for Sale', value: 'PROPERTY_FOR_SALE' },
            ].map((tab) => {
              const qs = new URLSearchParams();
              if (tab.value) qs.set('purpose', tab.value);
              if (activeDest) qs.set('destination', activeDest);
              return (
                <Link
                  key={tab.label}
                  href={qs.toString() ? `/stays?${qs.toString()}` : '/stays'}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    activePurpose === tab.value
                      ? 'bg-[#EAB308] text-[#070F1E]'
                      : 'border border-white/15 text-slate-300 hover:border-[#EAB308]/50 hover:text-white'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          {destinations.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Destination:</span>
              <Link
                href={activePurpose ? `/stays?purpose=${activePurpose}` : '/stays'}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  !activeDest ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                All
              </Link>
              {destinations.map((d) => {
                const qs = new URLSearchParams();
                if (activePurpose) qs.set('purpose', activePurpose);
                qs.set('destination', d.slug);
                return (
                  <Link
                    key={d.id}
                    href={`/stays?${qs.toString()}`}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      activeDest === d.slug
                        ? 'bg-[#EAB308]/20 text-[#EAB308]'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {d.name} · {COUNTRY_NAMES[d.countryCode] || d.countryCode}
                  </Link>
                );
              })}
            </div>
          )}
        </header>

        {stays.length === 0 ? (
          <section className="rounded-3xl border border-white/10 bg-[#0B1528] p-12 text-center">
            <h2 className="text-lg font-bold">No matching stays found</h2>
            <p className="mt-2 text-sm text-slate-400">
              Try clearing the destination or purpose filter.
            </p>
          </section>
        ) : (
          /* Full-Bleed Image Stay Cards matching PublicTourCard style */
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
                  ? 'For Sale'
                  : stay.purpose === 'LONG_TERM_RENTAL'
                    ? '/ month'
                    : '/ night';
              const countryLabel =
                COUNTRY_NAMES[stay.destination?.countryCode || stay.countryCode] ||
                stay.countryCode;

              return (
                <Link
                  key={stay.id}
                  href={`/stays/${stay.slug}`}
                  className="group relative flex h-[390px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/15 bg-[#0B1528] p-5 shadow-2xl transition-all duration-300 hover:-translate-y-1 hover:border-[#EAB308]/50"
                >
                  <img
                    src={stay.coverImage || '/talago-hero-red-sea-desert.png'}
                    alt={stay.localized?.title || stay.slug}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/55 to-black/25" />

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#EAB308] backdrop-blur-md">
                      {stay.propertyType} · {stay.purpose.replaceAll('_', ' ')}
                    </span>
                  </div>

                  <div className="relative z-10 space-y-2">
                    <p className="inline-flex items-center gap-1 text-xs font-bold text-[#00E5FF]">
                      <MapPin className="h-3.5 w-3.5" />
                      {stay.destination?.name || stay.city || 'Global'} · {countryLabel}
                    </p>
                    <h2 className="line-clamp-2 text-xl font-black leading-snug text-white">
                      {stay.localized?.title || stay.slug}
                    </h2>
                    <div className="flex items-center justify-between border-t border-white/15 pt-3 text-xs">
                      <span className="inline-flex items-center gap-3 text-slate-200">
                        <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" /> {stay.bedrooms} bd</span>
                        <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {stay.maxGuests}</span>
                      </span>
                      <span className="text-base font-black text-white">
                        {displayMinor ? formatMinorMoney(BigInt(displayMinor), stay.currency) : 'Enquire'}
                        <span className="ml-1 text-[11px] font-semibold text-slate-300">{unitLabel}</span>
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
