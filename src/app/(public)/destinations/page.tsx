import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Compass, Building2, ArrowRight } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { isStaysModuleEnabled } from '@/domains/stays/stayService';
import { parseSettingValue } from '@/lib/systemSettings';
import { DEFAULT_SYSTEM_SETTINGS, type SystemSettings } from '@/types/settings';
import PageHero from '@/components/public/PageHero';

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
};

export default async function DestinationsPage({
  searchParams,
}: {
  searchParams?: { q?: string };
}) {
  const q = searchParams?.q?.trim().toLowerCase() || '';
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

  const destinations = q
    ? destinationsRaw.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          (d.countryCode || '').toLowerCase().includes(q) ||
          (d.region || '').toLowerCase().includes(q)
      )
    : destinationsRaw;

  // Group destinations by Country
  const grouped = new Map<string, typeof destinations>();
  for (const dest of destinations) {
    const code = (dest.countryCode || 'EG').toUpperCase();
    const list = grouped.get(code) || [];
    list.push(dest);
    grouped.set(code, list);
  }

  return (
    <div className="min-h-screen bg-[#070F1E] text-white">
      <PageHero
        badge="Explore Regions"
        title="Destinations"
        description="Browse every city and coastal hub across Egypt, Turkey, and beyond — jump straight into curated Experiences or verified Stays."
        searchAction="/destinations"
        searchParamName="q"
        initialQuery={searchParams?.q || ''}
        searchPlaceholder="Search destinations, cities, countries..."
        totalLabel={`${destinations.length} Destinations`}
        banners={bannerData}
      />

      {/* Country Quick Jump Pills */}
      <div className="mx-auto max-w-7xl px-5 pt-8 lg:px-10">
        <div className="flex flex-wrap gap-2">
          {Array.from(grouped.keys()).map((code) => (
            <a
              key={code}
              href={`#country-${code}`}
              className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-bold text-slate-200 hover:border-[#00E5FF]/50 hover:text-[#00E5FF] transition-colors"
            >
              {COUNTRY_LABELS[code] || code} ({grouped.get(code)?.length || 0})
            </a>
          ))}
        </div>
      </div>

      {/* Country Sections */}
      <div className="mx-auto max-w-7xl space-y-14 px-5 py-12 lg:px-10">
        {Array.from(grouped.entries()).map(([code, items]) => {
          const countryName = COUNTRY_LABELS[code] || code;
          return (
            <section key={code} id={`country-${code}`} className="space-y-6 scroll-mt-24">
              <div className="flex items-end justify-between border-b border-white/10 pb-3">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-[0.25em] text-[#EAB308]">
                    {code}
                  </span>
                  <h2 className="text-2xl font-black text-white">{countryName}</h2>
                </div>
                <span className="text-xs font-semibold text-slate-400">
                  {items.length} {items.length === 1 ? 'Destination' : 'Destinations'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((dest) => {
                  const expCount = dest._count.tours;
                  const stayCount = dest._count.stayProperties;
                  const img = dest.imageUrl || '/talago-hero-red-sea-desert.png';

                  return (
                    <div
                      key={dest.id}
                      className="group relative h-[320px] overflow-hidden rounded-[22px] border border-white/10 bg-[#0B1528] shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#00E5FF]/40"
                    >
                      <Image
                        src={img}
                        alt={dest.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/45 to-black/15" />

                      <Link
                        href={`/destinations/${dest.slug}`}
                        className="absolute inset-0 z-10"
                        aria-label={`Explore ${dest.name}`}
                      />

                      <div className="relative z-20 flex h-full flex-col justify-between p-5 pointer-events-none">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#070F1E]/75 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-bold text-[#00E5FF]">
                            <MapPin className="h-3 w-3" />
                            {countryName}
                          </span>
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md group-hover:bg-[#00E5FF] group-hover:text-[#070F1E] transition-colors">
                            <ArrowRight className="h-4 w-4" />
                          </span>
                        </div>

                        <div>
                          <h3 className="text-2xl font-black text-white">{dest.name}</h3>
                          {dest.description && (
                            <p className="mt-1 text-xs text-slate-300 line-clamp-2">
                              {dest.description}
                            </p>
                          )}

                          <div className="mt-4 flex flex-wrap gap-2 pointer-events-auto">
                            <Link
                              href={`/experiences?destination=${dest.slug}`}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#00E5FF]/20 border border-[#00E5FF]/40 px-3 py-1.5 text-xs font-bold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#070F1E] transition-colors"
                            >
                              <Compass className="h-3.5 w-3.5" />
                              {expCount} Experiences
                            </Link>
                            {staysEnabled && (
                              <Link
                                href={`/stays?destination=${dest.slug}`}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD700]/20 border border-[#FFD700]/40 px-3 py-1.5 text-xs font-bold text-[#FFD700] hover:bg-[#FFD700] hover:text-[#070F1E] transition-colors"
                              >
                                <Building2 className="h-3.5 w-3.5" />
                                {stayCount} Stays
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
