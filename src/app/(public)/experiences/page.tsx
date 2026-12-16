import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { parseSettingValue, DEFAULT_SETTINGS } from '@/lib/systemSettings';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { listPublishedExperiences } from '@/domains/experiences/experienceService';
import { formatMinorMoney } from '@/core/money/money';
import Hero from '@/components/landing/Hero';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Experiences | TALAGO',
  description: 'Discover curated tours, excursions, transfers, activities, and local experiences on TALAGO.',
  alternates: { canonical: '/experiences' },
};

const CATEGORIES = [
  { key: '', label: 'All Experiences' },
  { key: 'TOURS', label: 'Tours & Excursions' },
  { key: 'TRANSFERS', label: 'Transfers' },
  { key: 'WATER_ACTIVITIES', label: 'Water & Sea' },
  { key: 'SAFARI_ADVENTURE', label: 'Safari & Adventure' },
  { key: 'PRIVATE_CHARTER', label: 'Private Charters' },
];

export default async function ExperiencesPage({
  searchParams,
}: {
  searchParams?: { q?: string; category?: string; destination?: string };
}) {
  const enabled = await isFeatureEnabled('domain.experiences');
  if (!enabled) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white">
          Experiences are currently unavailable
        </h1>
      </main>
    );
  }

  const [experiences, destinations, bannerSetting] = await Promise.all([
    listPublishedExperiences({
      query: searchParams?.q,
      category: searchParams?.category || undefined,
      destinationSlug: searchParams?.destination || undefined,
      limit: 60,
    }),
    prisma.destination.findMany({
      where: { isVisible: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, countryCode: true },
    }),
    prisma.systemSetting.findUnique({ where: { key: 'banners' } }),
  ]);

  const bannerData = bannerSetting
    ? { ...DEFAULT_SETTINGS.banners, ...parseSettingValue<Record<string, any>>(bannerSetting.value, {}) }
    : DEFAULT_SETTINGS.banners;

  const activeCategory = searchParams?.category || '';
  const activeDest = searchParams?.destination || '';

  return (
    <div className="min-h-screen bg-[#070F1E]">
      <Hero
        compact
        searchTarget="/experiences"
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
        heroBadge="TALAGO EXPERIENCES"
        heroTitle="Explore Experiences"
        heroTagline="Tours, excursions, transfers, water activities, and private journeys."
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
        {/* Category & Destination Filter Bar */}
        <div className="mb-8 space-y-4">
          <nav className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const qs = new URLSearchParams();
              if (cat.key) qs.set('category', cat.key);
              if (activeDest) qs.set('destination', activeDest);
              if (searchParams?.q) qs.set('q', searchParams.q);
              const href = qs.toString() ? `/experiences?${qs.toString()}` : '/experiences';
              return (
                <Link
                  key={cat.label}
                  href={href}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    activeCategory === cat.key
                      ? 'bg-[#00E5FF] text-[#070F1E]'
                      : 'border border-white/15 text-slate-300 hover:border-[#00E5FF]/50 hover:text-white'
                  }`}
                >
                  {cat.label}
                </Link>
              );
            })}
          </nav>

          {destinations.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Destinations:
              </span>
              <Link
                href={activeCategory ? `/experiences?category=${activeCategory}` : '/experiences'}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  !activeDest
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All
              </Link>
              {destinations.map((d) => {
                const qs = new URLSearchParams();
                if (activeCategory) qs.set('category', activeCategory);
                qs.set('destination', d.slug);
                return (
                  <Link
                    key={d.id}
                    href={`/experiences?${qs.toString()}`}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      activeDest === d.slug
                        ? 'bg-[#00E5FF]/20 text-[#00E5FF]'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {d.name} · {d.countryCode}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {experiences.length === 0 ? (
          <section className="rounded-2xl border border-white/10 bg-[#0B1528] p-12 text-center text-white">
            <h2 className="text-lg font-semibold">No matching experiences found</h2>
            <p className="mt-2 text-sm text-slate-400">
              Try clearing your filters or searching another destination.
            </p>
          </section>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {experiences.map((exp) => (
              <Link
                key={exp.id}
                href={`/experiences/${exp.slug}`}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0B1528] shadow-sm transition hover:border-[#00E5FF]/50"
              >
                <div className="aspect-[16/10] w-full bg-[#0F1E36] overflow-hidden">
                  <img
                    src={exp.coverImage || '/talago-hero-red-sea-desert.png'}
                    alt={exp.localized?.title || exp.slug}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#00E5FF]">
                    {exp.destination?.name || exp.city?.name || exp.category}
                    {exp.country?.name ? ` · ${exp.country.name}` : ''}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-white">
                    {exp.localized?.title || exp.slug}
                  </h2>
                  {exp.localized?.summary && (
                    <p className="mt-1 line-clamp-2 text-sm text-slate-300">
                      {exp.localized.summary}
                    </p>
                  )}
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-sm">
                    <span className="text-slate-400">
                      {Math.round(exp.durationMinutes / 60)}h
                    </span>
                    <span className="font-bold text-white">
                      {formatMinorMoney(BigInt(exp.basePriceMinor), exp.currency)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
