import type { Metadata } from 'next';
import { Suspense } from 'react';
import { StayPropertyType, StayPurpose } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { isStaysModuleEnabled, listPublishedStays } from '@/domains/stays/stayService';
import { parseSettingValue } from '@/lib/systemSettings';
import { DEFAULT_SYSTEM_SETTINGS, type SystemSettings } from '@/types/settings';
import PageHero from '@/components/public/PageHero';
import StaySearchHeader from '@/domains/stays/components/StaySearchHeader';
import StaysGrid from '@/domains/stays/components/StaysGrid';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Stays & Property Marketplace | TALAGO',
  description: 'Short-term stays, long-term rentals, villas, hotels, and properties for sale on TALAGO.',
  alternates: { canonical: '/stays' },
};

export default async function StaysPage({
  searchParams,
}: {
  searchParams?: {
    q?: string;
    search?: string;
    purpose?: string;
    propertyType?: string;
    destination?: string;
    bedrooms?: string;
    instant?: string;
    sort?: string;
  };
}) {
  if (!(await isStaysModuleEnabled())) {
    return (
      <main className="min-h-[60vh] bg-[#070F1E] px-4 py-24 text-center text-white">
        <h1 className="text-2xl font-black">Stays &amp; Properties are currently disabled</h1>
      </main>
    );
  }

  const queryText = searchParams?.q || searchParams?.search || undefined;

  const [allStays, destinations, totalCount, bannerSetting] = await Promise.all([
    listPublishedStays({
      query: queryText,
      purpose: (searchParams?.purpose as StayPurpose) || undefined,
      propertyType: (searchParams?.propertyType as StayPropertyType) || undefined,
      destinationSlug: searchParams?.destination || undefined,
    }),
    prisma.destination.findMany({
      where: { isVisible: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    }),
    prisma.stayProperty.count({ where: { status: 'PUBLISHED', archivedAt: null } }),
    prisma.systemSetting.findUnique({ where: { key: 'banners' } }),
  ]);

  let stays = [...allStays];
  if (searchParams?.bedrooms) {
    const minBr = Number(searchParams.bedrooms);
    if (!Number.isNaN(minBr)) stays = stays.filter((s) => s.bedrooms >= minBr);
  }
  if (searchParams?.instant === '1') {
    stays = stays.filter((s) => s.instantConfirm);
  }

  const getPriceNum = (s: (typeof stays)[number]) =>
    Number(s.salePriceMinor || s.monthlyPriceMinor || s.nightlyPriceMinor || '0');

  if (searchParams?.sort === 'price_asc') {
    stays.sort((a, b) => getPriceNum(a) - getPriceNum(b));
  } else if (searchParams?.sort === 'price_desc') {
    stays.sort((a, b) => getPriceNum(b) - getPriceNum(a));
  } else if (searchParams?.sort === 'guests_desc') {
    stays.sort((a, b) => b.maxGuests - a.maxGuests);
  }

  const bannerData = bannerSetting
    ? parseSettingValue<SystemSettings['banners']>(bannerSetting.value, DEFAULT_SYSTEM_SETTINGS.banners)
    : DEFAULT_SYSTEM_SETTINGS.banners;

  return (
    <main className="min-h-screen bg-[#070F1E] text-[#F8FAFC]">
      <PageHero
        badge="TALAGO Stays & Properties"
        title="Stays, Rentals & Properties"
        description="Handpicked hotels, luxury villas, long-term apartments, and properties for sale."
        searchAction="/stays"
        searchParamName="q"
        initialQuery={queryText || ''}
        searchPlaceholder="Search hotels, villas, apartments, cities..."
        totalLabel={`${totalCount} Available`}
        banners={bannerData}
      />

      <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 lg:px-10 lg:pb-28">
        <Suspense fallback={<div className="h-16 rounded-xl bg-white/5 animate-pulse" />}>
          <StaySearchHeader
            destinations={destinations}
            totalCount={totalCount}
            filteredCount={stays.length}
          />
        </Suspense>
        <div className="mt-8">
          <StaysGrid stays={stays} />
        </div>
      </div>
    </main>
  );
}
