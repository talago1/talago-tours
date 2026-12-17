import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Compass, Building2 } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { isStaysModuleEnabled } from '@/domains/stays/stayService';
import { parseSettingValue } from '@/lib/systemSettings';
import { DEFAULT_SYSTEM_SETTINGS, type SystemSettings } from '@/types/settings';
import PageHero from '@/components/public/PageHero';
import DestinationSearchHeader from '@/components/public/DestinationSearchHeader';

export const dynamic = 'force-dynamic';

const COUNTRY_LABELS: Record<string, string> = {
  EG: 'Egypt',
  TR: 'Turkey',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  GR: 'Greece',
  IT: 'Italy',
  FR: 'France',
  ES: 'Spain',
  TH: 'Thailand',
  ID: 'Indonesia',
};

export default async function DestinationsPage({
  searchParams,
}: {
  searchParams?: { q?: string; country?: string; region?: string; sort?: string };
}) {
  const q = searchParams?.q?.trim().toLowerCase() || '';
  const countryFilter = searchParams?.country?.toUpperCase() || '';
  const regionFilter = searchParams?.region || '';

  const [destinationsRaw, staysEnabled, bannerSetting] = await Promise.all([
    prisma.destination.findMany({
      where: { isVisible: true },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            tours: { where: { status: 'ACTIVE' } },
            stayProperties: { where: { status: 'PUBLISHED', archivedAt: null } },
          },
        },
      },
    }),
    isStaysModuleEnabled(),
    prisma.systemSetting.findUnique({ where: { key: 'banners' } }),
  ]);

  const bannerData = bannerSetting
    ? parseSettingValue<SystemSettings['banners']>(bannerSetting.value, DEFAULT_SYSTEM_SETTINGS.banners)
    : DEFAULT_SYSTEM_SETTINGS.banners;

  const countries = Array.from(new Set(destinationsRaw.map((d) => (d.countryCode || 'EG').toUpperCase())))
    .sort()
    .map((code) => ({ code, label: COUNTRY_LABELS[code] || code }));

  const regions = Array.from(new Set(destinationsRaw.map((d) => d.region).filter(Boolean) as string[])).sort();

  let destinations = destinationsRaw.filter((d) => {
    if (countryFilter && (d.countryCode || 'EG').toUpperCase() !== countryFilter) return false;
    if (regionFilter && (d.region || '') !== regionFilter) return false;
    if (q) {
      return (
        d.name.toLowerCase().includes(q) ||
        (d.countryCode || '').toLowerCase().includes(q) ||
        (d.region || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (searchParams?.sort === 'experiences_desc') {
    destinations = [...destinations].sort((a, b) => b._count.tours - a._count.tours);
  } else if (searchParams?.sort === 'stays_desc') {
    destinations = [...destinations].sort((a, b) => b._count.stayProperties - a._count.stayProperties);
  } else if (searchParams?.sort === 'name_asc') {
    destinations = [...destinations].sort((a, b) => a.name.localeCompare(b.name));
  }

  return (
    <main className="min-h-screen bg-[#070F1E] text-[#F8FAFC]">
      <PageHero
        badge="Explore Regions"
        title="Destinations"
        description="Choose any city or coastal hub to filter curated Experiences or verified Stays."
        searchAction="/destinations"
        searchParamName="q"
        initialQuery={searchParams?.q || ''}
        searchPlaceholder="Search destinations, cities, countries..."
        totalLabel={`${destinationsRaw.length} Destinations`}
        banners={bannerData}
      />

      <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 lg:px-10 lg:pb-28">
        <Suspense fallback={<div className="h-16 rounded-xl bg-white/5 animate-pulse" />}>
          <DestinationSearchHeader
            countries={countries}
            regions={regions}
            totalCount={destinationsRaw.length}
            filteredCount={destinations.length}
          />
        </Suspense>

        {destinations.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-white/10 bg-[#0B1528] p-12 text-center">
            <MapPin className="mx-auto h-10 w-10 text-slate-500 mb-3" />
            <p className="text-base font-bold text-white">No destinations match your filters</p>
            <Link
              href="/destinations"
              className="mt-4 inline-flex rounded-full border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-5 py-2 text-xs font-bold text-[#00E5FF]"
            >
              Reset Filters
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-3 sm:gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {destinations.map((dest) => {
              const code = (dest.countryCode || 'EG').toUpperCase();
              const countryName = COUNTRY_LABELS[code] || code;
              const img = dest.imageUrl && dest.imageUrl !== '/talago-hero-red-sea-desert.png' ? dest.imageUrl : null;

              return (
                <div
                  key={dest.id}
                  className="group relative aspect-[4/5] overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-br from-[#0D213F] via-[#0B1528] to-[#070F1E] shadow-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#00E5FF]/40"
                >
                  {img ? (
                    <Image
                      src={img}
                      alt={dest.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <MapPin className="h-14 w-14 text-[#00E5FF]/20" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/40 to-black/20" />

                  <Link
                    href={`/experiences?destination=${dest.slug}`}
                    className="absolute inset-0 z-10"
                    aria-label={`Browse ${dest.name} experiences`}
                  />

                  <div className="relative z-20 flex h-full flex-col justify-between p-4 pointer-events-none">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#070F1E]/80 backdrop-blur-md border border-white/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#00E5FF]">
                        <MapPin className="h-3 w-3 text-[#FFD700]" />
                        {countryName}
                      </span>
                      {dest.region && (
                        <span className="rounded-full bg-[#070F1E]/75 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[10px] font-bold text-slate-300">
                          {dest.region}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xl font-black text-white">{dest.name}</h3>
                      {dest.description && (
                        <p className="mt-1 text-xs text-slate-300 line-clamp-2">{dest.description}</p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2 pointer-events-auto">
                        <Link
                          href={`/experiences?destination=${dest.slug}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#00E5FF]/20 border border-[#00E5FF]/40 px-3 py-1.5 text-[11px] font-bold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#070F1E] transition-colors"
                        >
                          <Compass className="h-3.5 w-3.5" />
                          {dest._count.tours} Experiences
                        </Link>
                        {staysEnabled && (
                          <Link
                            href={`/stays?destination=${dest.slug}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD700]/20 border border-[#FFD700]/40 px-3 py-1.5 text-[11px] font-bold text-[#FFD700] hover:bg-[#FFD700] hover:text-[#070F1E] transition-colors"
                          >
                            <Building2 className="h-3.5 w-3.5" />
                            {dest._count.stayProperties} Stays
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
