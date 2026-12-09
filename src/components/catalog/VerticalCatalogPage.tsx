import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';

const getCachedCatalogMeta = unstable_cache(
  async () => {
    const [totalCount, destinations, bannerSetting] = await Promise.all([
      prisma.tour.count({ where: { status: 'ACTIVE' } }),
      prisma.destination.findMany({
        where: { isVisible: true, tours: { some: { status: 'ACTIVE' } } },
        orderBy: { name: 'asc' },
        select: { name: true, slug: true },
      }),
      prisma.systemSetting.findUnique({ where: { key: 'banners' } }),
    ]);
    return { totalCount, destinations, bannerSetting };
  },
  ['tours-catalog-meta-v2'],
  { revalidate: 120, tags: ['tours', 'destinations', 'settings'] }
);
import { parseSettingValue } from '@/lib/systemSettings';
import { SystemSettings, DEFAULT_SYSTEM_SETTINGS } from '@/types/settings';
import { resolveServerLanguage } from '@/lib/i18n.server';
import { resolveCategoryFilter } from '@/utils/tourCategory';
import TourSearchHeaderWrapper from '@/components/public/TourSearchHeaderWrapper';
import ToursGrid from './ToursGrid';
import ToursHero from './ToursHero';
import StaysCatalogView from './StaysCatalogView';

const experiencesBaseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://talago.com';
import { getToursMetadata } from '@/lib/seoMetadata';

export async function generateCatalogMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  const lang = resolveServerLanguage(searchParams);
  return getToursMetadata(lang);
}

function buildSort(orderBy: string | undefined): Record<string, 'asc' | 'desc'> {
  switch (orderBy) {
    case 'price_asc':    return { adultPrice: 'asc'  as const };
    case 'price_desc':   return { adultPrice: 'desc' as const };
    case 'duration_asc': return { durationHours: 'asc'  as const };
    case 'duration_desc':return { durationHours: 'desc' as const };
    case 'rating_desc':  return { ratingAverage: 'desc' as const };
    case 'popular':      return { isBestSeller: 'desc' as const };
    default:             return { isBestSeller: 'desc' as const };
  }
}

interface CatalogPageProps {
  fixedVertical: 'EXPERIENCE' | 'STAY';
  searchParams: {
    destination?: string;
    vertical?: string;
    experienceType?: string;
    type?: string;
    stayType?: string;
    rooms?: string;
    amenity?: string;
    /** Legacy alias — the homepage hero and quick pills used to emit this. */
    category?: string;
    search?: string;
    sort?: string;
    duration?: string;
    rating?: string;
    maxPrice?: string;
    pickup?: string;
    date?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: string;
  };
}

async function CatalogContent({
  fixedVertical,
  searchParams: filters,
}: {
  fixedVertical: 'EXPERIENCE' | 'STAY';
  searchParams: CatalogPageProps['searchParams'];
}) {
  const where: Record<string, unknown> = { status: 'ACTIVE' };

  if (filters.destination) {
    where.destination = { slug: filters.destination };
  }

  const expType = (filters.experienceType || '').toUpperCase();
  if (fixedVertical === 'STAY') {
    where.vertical = 'STAY';
  } else if (expType === 'TRANSFER' || expType === 'SERVICE') {
    where.OR = [{ vertical: expType }, { vertical: 'EXPERIENCE', experienceType: expType }];
  } else if (expType === 'TRIP' || expType === 'TOUR') {
    where.vertical = 'EXPERIENCE';
    where.OR = [{ experienceType: expType }, { experienceType: null }];
  } else {
    where.vertical = { in: ['EXPERIENCE', 'TRANSFER', 'SERVICE'] };
  }

  // `type` is canonical; `category` is accepted so older shared links keep working.
  const dbCategories = resolveCategoryFilter(filters.type ?? filters.category);
  if (dbCategories && dbCategories.length > 0) {
    where.category = { in: dbCategories, mode: 'insensitive' };
  }

  // Faceted duration filtering
  if (filters.duration) {
    if (filters.duration === 'quick') {
      where.durationHours = { lte: 2 };
    } else if (filters.duration === 'half') {
      where.durationHours = { gt: 2, lte: 4 };
    } else if (filters.duration === 'extended') {
      where.durationHours = { gt: 4, lte: 8 };
    } else if (filters.duration === 'fullday') {
      where.durationHours = { gt: 8 };
    }
  }

  // Faceted rating filtering
  if (filters.rating) {
    const minRating = parseFloat(filters.rating);
    if (!isNaN(minRating)) {
      where.ratingAverage = { gte: minRating };
    }
  }

  // Faceted price ceiling filtering
  if (filters.maxPrice) {
    const max = parseFloat(filters.maxPrice);
    if (!isNaN(max)) {
      where.adultPrice = { lte: max };
    }
  }

  // Faceted hotel pickup inclusion
  if (filters.pickup === 'true' || filters.pickup === '1') {
    where.hotelPickupIncluded = true;
  }

  // Live guest capacity & calendar availability filtering
  if (filters.guests) {
    const guestsNum = parseInt(filters.guests, 10);
    if (!isNaN(guestsNum) && guestsNum > 0) {
      where.maxCapacity = { gte: guestsNum };
    }
  }

  const targetDateStr = filters.checkIn || filters.date;
  if (targetDateStr && /^\d{4}-\d{2}-\d{2}$/.test(targetDateStr)) {
    const targetDate = new Date(`${targetDateStr}T00:00:00.000Z`);
    if (!isNaN(targetDate.getTime())) {
      where.availability = {
        none: {
          date: targetDate,
          status: { in: ['SOLD_OUT', 'CLOSED', 'BLACKOUT', 'WEATHER_CANCELLED', 'PRIVATE_EVENT'] },
        },
      };
    }
  }

  const [{ totalCount, destinations }, allTours] = await Promise.all([
    getCachedCatalogMeta(),
    prisma.tour.findMany({
      where,
      orderBy: [
        buildSort(filters.sort),
        { ratingAverage: 'desc' },
        { ratingCount: 'desc' },
      ],
      take: 48,
      select: {
        id: true,
        slug: true,
        vertical: true,
        coverImage: true,
        galleryImages: true,
        thumbnailUrl: true,
        basePriceMinor: true,
        currency: true,
        duration: true,
        durationHours: true,
        translations: true,
        displayExcerpt: true,
        cardExcerpt: true,
        category: true,
        ratingAverage: true,
        ratingCount: true,
        adultPriceMinor: true,
        originalPriceMinor: true,
        isBestSeller: true,
        isFeatured: true,
        isNew: true,
        customBadge: true,
        hotelPickupIncluded: true,
        allowPayAtLocation: true,
        freeCancellationHours: true,
        instantConfirmation: true,
        latitude: true,
        longitude: true,
        destination: {
          select: { name: true, slug: true, latitude: true, longitude: true },
        },
        supplier: {
          select: { companyName: true, verificationStatus: true, isSuperhost: true },
        },
      },
    }),
  ]);

  // Multi-entity search matching: tour titles/excerpts, destination name, or category
  const tours = (filters.search
    ? allTours.filter((t) => {
        const lower = filters.search!.toLowerCase().trim();
        const tData = (t.translations as Record<string, { title?: string; shortDescription?: string; overview?: string }>) || {};
        const matchesTitleOrDesc = Object.values(tData).some(
          (entry) =>
            (entry?.title && entry.title.toLowerCase().includes(lower)) ||
            (entry?.shortDescription && entry.shortDescription.toLowerCase().includes(lower)),
        );
        const matchesDestination = t.destination?.name?.toLowerCase().includes(lower);
        const matchesCategory = t.category?.toLowerCase().includes(lower);
        return matchesTitleOrDesc || matchesDestination || matchesCategory;
      })
    : allTours).map((t) => ({
      ...t,
      basePriceUSD: t.basePriceMinor / 100,
      basePrice: t.basePriceMinor / 100,
      priceAdult: t.adultPriceMinor / 100,
      adultPrice: t.adultPriceMinor / 100,
      originalPrice: t.originalPriceMinor != null ? t.originalPriceMinor / 100 : null,
    }));

  const filteredCount = tours.length;

  const experienceTypePills = [
    { key: '', label: 'All Experiences', href: '/experiences' },
    { key: 'TRIP', label: 'Trips', href: '/experiences?experienceType=TRIP' },
    { key: 'TOUR', label: 'Tours', href: '/experiences?experienceType=TOUR' },
    { key: 'TRANSFER', label: 'Transfers', href: '/experiences?experienceType=TRANSFER' },
    { key: 'SERVICE', label: 'Services', href: '/experiences?experienceType=SERVICE' },
  ];

  if (fixedVertical === 'STAY') {
    return (
      <StaysCatalogView
        stays={tours}
        destinations={destinations}
        initialFilters={filters}
      />
    );
  }

  return (
    <div id="catalog" className="scroll-mt-8">
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1 snap-x snap-mandatory">
        {experienceTypePills.map((pill) => {
          const isActive = expType === pill.key || (!expType && pill.key === '');
          return (
            <Link
              key={pill.key || 'all'}
              href={pill.href}
              className={`snap-start shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                isActive
                  ? 'bg-[#00E5FF] text-[#070F1E] shadow-md shadow-[#00E5FF]/20'
                  : 'border border-white/10 bg-[#0B1528] text-slate-300 hover:border-[#00E5FF]/40 hover:text-white'
              }`}
            >
              {pill.label}
            </Link>
          );
        })}
      </div>
      <TourSearchHeaderWrapper
        destinations={destinations}
        totalCount={totalCount}
        filteredCount={filteredCount}
      />
      <div className="mt-8">
        <ToursGrid tours={tours} />
      </div>
    </div>
  );
}

export default async function VerticalCatalogPage({ fixedVertical, searchParams }: CatalogPageProps) {
  if (fixedVertical === 'STAY') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#070F1E]" />}>
        <CatalogContent fixedVertical="STAY" searchParams={searchParams} />
      </Suspense>
    );
  }

  const { totalCount, bannerSetting } = await getCachedCatalogMeta();

  const bannerData = bannerSetting
    ? parseSettingValue<SystemSettings['banners']>(bannerSetting.value, DEFAULT_SYSTEM_SETTINGS.banners)
    : DEFAULT_SYSTEM_SETTINGS.banners;

  return (
    <main className="min-h-screen bg-[#070F1E] text-[#F8FAFC]">
      <ToursHero totalCount={totalCount} banners={bannerData} />

      <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 lg:px-10 lg:pb-28">
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="animate-pulse rounded-[2rem] border border-white/5 bg-white/[0.04]">
                  <div className="aspect-[4/3] rounded-t-[2rem] bg-white/10" />
                  <div className="space-y-3 p-6">
                    <div className="h-4 w-3/4 rounded bg-white/10" />
                    <div className="h-3 w-1/2 rounded bg-white/10" />
                    <div className="h-8 w-full rounded bg-white/10" />
                  </div>
                </div>
              ))}
            </div>
          }
        >
          <CatalogContent fixedVertical={fixedVertical} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
