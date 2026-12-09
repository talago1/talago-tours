import { prisma } from '@/lib/prisma';
import AdminToursClient from './AdminToursClient';
import { safeParseItinerary, safeParseReviews } from '@/utils/tourJsonSchemas';

export const dynamic = 'force-dynamic';

export default async function AdminToursPage() {
  const [tours, destinations, zones] = await Promise.all([
    prisma.tour.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        slug: true,
        type: true,
        vertical: true,
        category: true,
        adultPriceMinor: true,
        basePriceMinor: true,
        currency: true,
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
        childPriceMinor: true,
        childMinAge: true,
        childMaxAge: true,
        infantPriceMinor: true,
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
  ]);

  // Convert decimal to number if needed or cast types
  const mappedTours = tours.map(t => ({
    ...t,
    zoneId: t.zoneId ?? undefined,
    destinationId: t.destinationId ?? '',
    destination: t.destination ?? { name: '' },
    status: t.status ?? 'ACTIVE',
    vertical: t.vertical ?? 'EXPERIENCE',
    category: t.category ?? null,
    isFeatured: t.isFeatured ?? false,
    isBestSeller: t.isBestSeller ?? false,
    adultPrice: (t.adultPriceMinor || t.basePriceMinor || 0) / 100,
    basePriceUSD: (t.basePriceMinor || 0) / 100,
    childPrice: t.childPriceMinor != null ? t.childPriceMinor / 100 : null,
    infantPrice: t.infantPriceMinor != null ? t.infantPriceMinor / 100 : null,
    pickupTime: t.pickupTime ?? undefined,
    pickupDescription: t.pickupDescription ?? undefined,
    whatToBring: t.whatToBring ?? undefined,
    cancellationPolicy: t.cancellationPolicy ?? undefined,
    hotelPickupIncluded: t.hotelPickupIncluded ?? false,
    allowDeposit: t.allowDeposit ?? false,
    depositPercentage: t.depositPercentage ?? 100,
    allowPayAtLocation: t.allowPayAtLocation ?? true,
    childMinAge: t.childMinAge ?? undefined,
    childMaxAge: t.childMaxAge ?? undefined,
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

  return (
    <AdminToursClient
      initialTours={mappedTours}
      destinations={destinations}
      zones={zones}
    />
  );
}
