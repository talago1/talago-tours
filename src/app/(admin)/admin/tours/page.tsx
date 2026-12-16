import { prisma } from '@/lib/prisma';
import AdminCatalogTabs from './AdminCatalogTabs';
import { safeParseItinerary, safeParseReviews } from '@/utils/tourJsonSchemas';
import { formatMinorMoney } from '@/core/money/money';

export const dynamic = 'force-dynamic';

export default async function AdminToursPage() {
  const [tours, destinations, zones, stays] = await Promise.all([
    prisma.tour.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        slug: true,
        type: true,
        category: true,
        adultPrice: true,
        basePriceUSD: true,
        status: true,
        translations: true,
        coverImage: true,
        galleryImages: true,
        destinationId: true,
        zoneId: true,
        maxCapacity: true,
        durationHours: true,
        pickupTime: true,
        pickupDescription: true,
        whatToBring: true,
        cancellationPolicy: true,
        hotelPickupIncluded: true,
        allowDeposit: true,
        depositPercentage: true,
        allowPayAtLocation: true,
        childPrice: true,
        childMinAge: true,
        childMaxAge: true,
        infantPrice: true,
        infantMinAge: true,
        infantMaxAge: true,
        ageRestrictionsNotes: true,
        itinerary: true,
        cardExcerpt: true,
        showExcerptOnCard: true,
        reviews: true,
        ratingAverage: true,
        ratingCount: true,
        isFeatured: true,
        isBestSeller: true,
        tourOptions: true,
        pickupTimes: true,
        highlights: true,
        inclusions: true,
        safetyGuidelines: true,
        destination: { select: { name: true } },
      },
    }),
    prisma.destination.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
    prisma.zone.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
    prisma.stayProperty.findMany({
      where: { archivedAt: null },
      orderBy: { updatedAt: 'desc' },
      include: {
        translations: { where: { locale: 'en' }, take: 1 },
        destination: { select: { name: true, countryCode: true } },
      },
    }),
  ]);

  // Convert decimal to number if needed or cast types
  const mappedTours = tours.map(t => ({
    ...t,
    zoneId: t.zoneId ?? undefined,
    destinationId: t.destinationId ?? '',
    destination: t.destination ?? { name: '' },
    status: t.status ?? 'ACTIVE',
    category: t.category ?? null,
    isFeatured: t.isFeatured ?? false,
    isBestSeller: t.isBestSeller ?? false,
    adultPrice: Number(t.adultPrice || t.basePriceUSD || 0),
    basePriceUSD: Number(t.basePriceUSD || 0),
    pickupTime: t.pickupTime ?? undefined,
    pickupDescription: t.pickupDescription ?? undefined,
    whatToBring: t.whatToBring ?? undefined,
    cancellationPolicy: t.cancellationPolicy ?? undefined,
    hotelPickupIncluded: t.hotelPickupIncluded ?? false,
    allowDeposit: t.allowDeposit ?? false,
    depositPercentage: t.depositPercentage ?? 100,
    allowPayAtLocation: t.allowPayAtLocation ?? true,
    childPrice: t.childPrice ?? undefined,
    childMinAge: t.childMinAge ?? undefined,
    childMaxAge: t.childMaxAge ?? undefined,
    infantPrice: t.infantPrice ?? undefined,
    infantMinAge: t.infantMinAge ?? undefined,
    infantMaxAge: t.infantMaxAge ?? undefined,
    ageRestrictionsNotes: t.ageRestrictionsNotes ?? undefined,
    cardExcerpt: t.cardExcerpt ?? undefined,
    showExcerptOnCard: t.showExcerptOnCard ?? true,
    itinerary: safeParseItinerary(t.itinerary),
    reviews: safeParseReviews(t.reviews),
    ratingAverage: t.ratingAverage ?? undefined,
    ratingCount: t.ratingCount ?? undefined,
    tourOptions: Array.isArray(t.tourOptions) ? (t.tourOptions as unknown as any[]) : null,
    pickupTimes: Array.isArray(t.pickupTimes) ? t.pickupTimes : [],
    highlights: Array.isArray(t.highlights) ? t.highlights as string[] : [],
    inclusions: Array.isArray(t.inclusions) ? t.inclusions as string[] : [],
    safetyGuidelines: Array.isArray(t.safetyGuidelines) ? t.safetyGuidelines as string[] : [],
    galleryImages: Array.isArray(t.galleryImages) ? t.galleryImages : [],
  }));

  const mappedStays = stays.map((s) => {
    const priceMinor =
      s.purpose === 'PROPERTY_FOR_SALE'
        ? s.salePriceMinor
        : s.purpose === 'LONG_TERM_RENTAL'
          ? s.monthlyPriceMinor
          : s.nightlyPriceMinor;
    return {
      id: s.id,
      slug: s.slug,
      title: s.translations[0]?.title || s.slug,
      purpose: s.purpose,
      propertyType: s.propertyType,
      city: s.city || s.destination?.name || null,
      countryCode: s.countryCode || s.destination?.countryCode || 'EG',
      currency: s.currency,
      priceDisplay:
        priceMinor != null ? formatMinorMoney(priceMinor, s.currency) : 'Enquire',
      status: s.status,
      coverImage: s.coverImage,
      bedrooms: s.bedrooms,
      maxGuests: s.maxGuests,
    };
  });

  return (
    <AdminCatalogTabs
      initialTours={mappedTours}
      destinations={destinations}
      zones={zones}
      initialStays={mappedStays}
    />
  );
}
