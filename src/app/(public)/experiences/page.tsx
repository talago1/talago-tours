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
  description: 'Discover curated tours, excursions, activities, and local experiences on TALAGO.',
  alternates: { canonical: '/experiences' },
};

export default async function ExperiencesPage({
  searchParams,
}: {
  searchParams?: { q?: string; category?: string; destination?: string };
}) {
  const enabled = await isFeatureEnabled('domain.experiences');
  if (!enabled) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Experiences are currently unavailable
        </h1>
      </main>
    );
  }

  const [experiences, bannerSetting] = await Promise.all([
    listPublishedExperiences({
      query: searchParams?.q,
      category: searchParams?.category,
      destinationSlug: searchParams?.destination,
    }),
    prisma.systemSetting.findUnique({ where: { key: 'banners' } }),
  ]);

  const bannerData = bannerSetting
    ? { ...DEFAULT_SETTINGS.banners, ...parseSettingValue<Record<string, any>>(bannerSetting.value, {}) }
    : DEFAULT_SETTINGS.banners;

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
        {experiences.length === 0 ? (
          <section className="rounded-2xl border border-white/10 bg-[#0B1528] p-12 text-center text-white">
            <h2 className="text-lg font-semibold">No published experiences yet</h2>
            <p className="mt-2 text-sm text-slate-400">
              Experiences will appear here as soon as they are approved and published.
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
                <div className="aspect-[16/10] w-full bg-[#0F1E36]">
                  {exp.coverImage && (
                    <img
                      src={exp.coverImage}
                      alt={exp.localized?.title || exp.slug}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#00E5FF]">
                    {exp.destination?.name || exp.city?.name || exp.category}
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
