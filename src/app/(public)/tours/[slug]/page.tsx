export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import TourDetailsClient from './TourDetailsClient';
import type { ReviewDistribution, ApprovedReview } from '@/types/review';
import type { Metadata } from 'next';
import { safeParseItinerary, safeParseReviews } from '@/utils/tourJsonSchemas';
import { resolveServerLanguage } from '@/lib/i18n.server';

import { buildTourDetailSEO } from '@/lib/seoMetadata';
import { getStartingTicketPrice } from '@/domains/experiences/tickets';

interface Props {
  params: { slug: string };
  searchParams?: Record<string, string | string[] | undefined>;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const lang = resolveServerLanguage(searchParams);
  let tour = await prisma.tour.findUnique({
    where: { slug: params.slug },
    select: {
      translations: true,
      coverImage: true,
      priceAdult: true,
      adultPrice: true,
      basePrice: true,
      metaTitle: true,
      metaDescription: true,
      keywords: true,
      destination: { select: { name: true } },
    },
  });

  if (!tour) {
    tour = await prisma.tour.findUnique({
      where: { id: params.slug },
      select: {
        translations: true,
        coverImage: true,
        priceAdult: true,
        adultPrice: true,
        basePrice: true,
        metaTitle: true,
        metaDescription: true,
        keywords: true,
        destination: { select: { name: true } },
      },
    });
  }

  if (!tour) {
    const redirectRecord = await prisma.tourRedirect.findUnique({
      where: { sourceSlug: params.slug },
    });
    if (redirectRecord) {
      redirect(`/tours/${redirectRecord.targetSlug}`);
    }
  }

  const t = tour?.translations as Record<string, { title?: string; description?: string; seoTitle?: string; seoDescription?: string }> | undefined;
  const localized = t?.[lang];
  const english = t?.en;
  const title =
    (localized?.seoTitle || localized?.title) ||
    tour?.metaTitle ||
    english?.seoTitle ||
    english?.title ||
    'Egypt Tour';
  const description =
    (localized?.seoDescription || localized?.description) ||
    tour?.metaDescription ||
    english?.seoDescription ||
    english?.description ||
    'Curated tour and experience in Egypt.';

  const price = tour?.priceAdult ?? tour?.adultPrice ?? tour?.basePrice ?? null;

  return buildTourDetailSEO({
    title,
    description,
    slug: params.slug,
    coverImage: tour?.coverImage,
    destinationName: tour?.destination?.name,
    lang,
    price,
    currency: 'USD',
    keywords: tour?.keywords,
  });
}

export default async function TourDetailPage({ params }: Props) {
  let tour = await prisma.tour.findUnique({
    where: { slug: params.slug },
    select: {
      id: true,
      slug: true,
      basePrice: true,
      basePriceUSD: true,
      duration: true,
      durationHours: true,
      maxCapacity: true,
      thumbnailUrl: true,
      coverImage: true,
      galleryImages: true,
      category: true,
      status: true,
      translations: true,
      highlights: true,
      inclusions: true,
      exclusions: true,
      itinerary: true,
      routeStops: true,
      whatToBring: true,
      safetyGuidelines: true,
      fitnessLevel: true,
      accessibilityNotes: true,
      mobilityNotes: true,
      instantConfirmation: true,
      pickupDescription: true,
      hotelPickupIncluded: true,
      ratingAverage: true,
      ratingCount: true,
      isNew: true,
      adultPrice: true,
      priceAdult: true,
      originalPrice: true,
      childPrice: true,
      priceChild: true,
      infantPrice: true,
      pickupTime: true,
      pickupTimes: true,
      pickupType: true,
      meetingPointName: true,
      meetingPointAddress: true,
      meetingPointLat: true,
      meetingPointLng: true,
      meetingPointLandmark: true,
      meetingPointInstructions: true,
      meetingPointMapUrl: true,
      meetingPointImageUrl: true,
      cancellationPolicy: true,
      freeCancellationHours: true,
      cutoffHours: true,
      bookingQuestions: true,
      hasGuide: true,
      guideLanguages: true,
      allowDeposit: true,
      depositPercentage: true,
      allowPayAtLocation: true,
      images: true,
      reviews: true,
      reviewEntries: {
        where: {
          status: 'APPROVED',
          isVisible: true,
          isSeeded: false,
        },
        select: {
          id: true,
          customerName: true,
          reviewerName: true,
          country: true,
          rating: true,
          comment: true,
          source: true,
          reviewDate: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      },
      ageRestrictionsNotes: true,
      destinationId: true,
      tourOptions: true,
      destination: {
        select: { name: true, slug: true },
      },
    },
  });

  if (!tour) {
    tour = await prisma.tour.findUnique({
      where: { id: params.slug },
      select: {
        id: true,
        slug: true,
        basePrice: true,
        basePriceUSD: true,
        duration: true,
        durationHours: true,
        maxCapacity: true,
        thumbnailUrl: true,
        coverImage: true,
        galleryImages: true,
        category: true,
        status: true,
        translations: true,
        highlights: true,
        inclusions: true,
        exclusions: true,
        itinerary: true,
        routeStops: true,
        whatToBring: true,
        safetyGuidelines: true,
        fitnessLevel: true,
        accessibilityNotes: true,
        mobilityNotes: true,
        instantConfirmation: true,
        pickupDescription: true,
        hotelPickupIncluded: true,
        ratingAverage: true,
        ratingCount: true,
        isNew: true,
        adultPrice: true,
        priceAdult: true,
        originalPrice: true,
        childPrice: true,
        priceChild: true,
        infantPrice: true,
        pickupTime: true,
        pickupTimes: true,
        pickupType: true,
        meetingPointName: true,
        meetingPointAddress: true,
        meetingPointLat: true,
        meetingPointLng: true,
        meetingPointLandmark: true,
        meetingPointInstructions: true,
        meetingPointMapUrl: true,
        meetingPointImageUrl: true,
        cancellationPolicy: true,
        freeCancellationHours: true,
        cutoffHours: true,
        bookingQuestions: true,
        allowDeposit: true,
        depositPercentage: true,
        allowPayAtLocation: true,
        images: true,
        reviews: true,
        reviewEntries: {
          where: {
            status: 'APPROVED',
            isVisible: true,
            isSeeded: false,
          },
          select: {
            id: true,
            customerName: true,
            reviewerName: true,
            country: true,
            rating: true,
            comment: true,
            originalText: true,
            originalLanguage: true,
            translatedText: true,
            source: true,
            sourceUrl: true,
            reviewDate: true,
            status: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        ageRestrictionsNotes: true,
        destinationId: true,
        tourOptions: true,
        hasGuide: true,
        guideLanguages: true,
        destination: {
          select: { name: true, slug: true },
        },
      },
    });
  }

  if (!tour || (tour.status && tour.status.toUpperCase() !== 'ACTIVE')) {
    const redirectRecord = await prisma.tourRedirect.findUnique({
      where: { sourceSlug: params.slug },
    });
    if (redirectRecord) {
      redirect(`/tours/${redirectRecord.targetSlug}`);
    }
    notFound();
  }

  // Fetch related active tours from the same destination (or general active tours)
  const rawRelated = await prisma.tour.findMany({
    where: {
      status: 'ACTIVE',
      id: { not: tour.id },
      ...(tour.destinationId ? { destinationId: tour.destinationId } : {}),
    },
    take: 4,
    orderBy: { ratingAverage: 'desc' },
    select: {
      id: true,
      slug: true,
      coverImage: true,
      thumbnailUrl: true,
      basePrice: true,
      basePriceUSD: true,
      adultPrice: true,
      priceAdult: true,
      duration: true,
      durationHours: true,
      ratingAverage: true,
      category: true,
      translations: true,
      destination: {
        select: { name: true, slug: true },
      },
    },
  });

  const relatedTours = rawRelated.map((rt) => {
    const rTrans = rt.translations as Record<string, { title?: string }> | null;
    const rTitle = rTrans?.en?.title || 'Tour Experience';
    const effectivePrice = rt.priceAdult ?? rt.adultPrice ?? rt.basePrice ?? rt.basePriceUSD ?? 0;
    return {
      id: rt.id,
      slug: rt.slug,
      title: rTitle,
      basePrice: effectivePrice,
      duration: rt.duration || (rt.durationHours ? `${rt.durationHours}h` : null),
      rating: rt.ratingAverage || 5,
      thumbnailUrl: rt.thumbnailUrl || rt.coverImage || null,
      category: (rt.category as any) || null,
      destination: rt.destination || { name: 'Red Sea', slug: 'red-sea' },
      translations: rt.translations,
    };
  });

  const translations = tour.translations as Record<string, { title?: string; description?: string }>;
  const title = translations?.en?.title ?? 'Tour';
  const description = translations?.en?.description ?? '';

  const transObj = tour.translations as Record<string, any> | null;
  const enObj = transObj?.en || {};
  const requirements = enObj.requirements || null;
  const accessibilityNotes = enObj.accessibilityNotes || null;
  const wheelchairAccessible = enObj.wheelchairAccessible ?? null;
  const strollerAccessible = enObj.strollerAccessible ?? null;
  const safetyGuidelines = Array.isArray(enObj.safetyGuidelines) ? enObj.safetyGuidelines : [];
  const faqItems = Array.isArray(enObj.faqItems) ? enObj.faqItems : [];
  const rawTourOptions = Array.isArray(tour.tourOptions) ? (tour.tourOptions as any[]) : [];
  const tourOptions = rawTourOptions
    .filter((opt): opt is Record<string, any> => typeof opt === 'object' && opt !== null)
    .map((opt) => ({
      id: String(opt.id || ''),
      title: opt.title ? String(opt.title) : undefined,
      name: opt.name ? String(opt.name) : undefined,
      description: opt.description ? String(opt.description) : undefined,
      price: Number(opt.price || 0),
      priceType: opt.priceType ? String(opt.priceType) : undefined,
      enabled: opt.enabled !== false,
      labels: opt.labels && typeof opt.labels === 'object' ? opt.labels : undefined,
      descriptions: opt.descriptions && typeof opt.descriptions === 'object' ? opt.descriptions : undefined,
    }));
  const routeStops = Array.isArray(tour.routeStops)
    ? (tour.routeStops as Array<Record<string, unknown>>)
        .filter((stop) => typeof stop === 'object' && stop !== null)
        .map((stop, index) => ({
          id: String(stop.id || `route-${index}`),
          name: String(stop.name || ''),
          description: typeof stop.description === 'string' ? stop.description : '',
          order: Number(stop.order ?? index + 1),
          durationMinutes: typeof stop.durationMinutes === 'number' ? stop.durationMinutes : undefined,
        }))
        .filter((stop) => stop.name)
        .sort((a, b) => a.order - b.order)
    : [];

  // Real reviews ONLY: relation entries already filtered to isVisible=true, isSeeded=false, status=APPROVED.
  // JSON reviews column is legacy and may contain seeded data — exclude it entirely from counts.
  const relationReviews = (tour.reviewEntries ?? []);

  const combinedRawReviews = relationReviews.map((r) => ({
    id: r.id,
    customerName: r.reviewerName || r.customerName || 'Verified Guest',
    rating: r.rating,
    comment: r.comment ?? '',
    source: (r as any).source ?? null,
    country: (r as any).country ?? null,
    reviewDate: (r as any).reviewDate ?? null,
    status: r.status,
    createdAt: r.createdAt,
  }));

  const distributionMap: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  combinedRawReviews.forEach((r) => {
    const stars = r.rating ?? 5;
    if (distributionMap[stars] !== undefined) {
      distributionMap[stars]++;
    }
  });

  const total = combinedRawReviews.length;
  const distribution: ReviewDistribution[] = Object.entries(distributionMap).map(([star, count]) => ({
    star: Number(star),
    count,
    percentage: total > 0 ? Math.round((count / total) * 100) : 0,
  }));

  const reviews: ApprovedReview[] = combinedRawReviews.map((r) => ({
    id: r.id,
    customerName: r.customerName,
    rating: r.rating ?? 5,
    comment: r.comment,
    createdAt: r.reviewDate
      ? new Date(r.reviewDate).toISOString()
      : r.createdAt
        ? new Date(r.createdAt).toISOString()
        : new Date().toISOString(),
  }));

  // 0 real reviews → effectiveRatingAverage stays 0 → "New" badge displayed in TourDetailsClient
  const effectiveReviewCount = reviews.length;
  const effectiveRatingAverage =
    effectiveReviewCount > 0
      ? reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / effectiveReviewCount
      : 0;

  const basePrice = tour.basePrice ? Number(tour.basePrice) : (tour.basePriceUSD ?? 0);

  // Gather all available images for the hero slider — safe cast
  const galleryArray = Array.isArray(tour.galleryImages) ? (tour.galleryImages as string[]) : [];
  const legacyImages = Array.isArray(tour.images) ? (tour.images as string[]) : [];
  const allImages = [
    tour.coverImage,
    ...galleryArray,
    ...legacyImages,
    tour.thumbnailUrl,
  ].filter((x): x is string => typeof x === 'string' && x.length > 0);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://talago-tours.com';

  // Fetch active dynamic ticket tiers for this experience
  const rawTicketTypes = await prisma.experienceTicketType.findMany({
    where: { tourId: tour.id, isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  const serializedTicketTypes = rawTicketTypes.map((t) => ({
    id: t.id,
    tourId: t.tourId,
    name: (t.name as Record<string, string> | string) ?? { en: 'Standard' },
    description: (t.description as Record<string, string> | string | null) ?? null,
    pricingMode: t.pricingMode,
    peoplePerTicket: t.peoplePerTicket,
    priceMinor: t.priceMinor.toString(),
    originalPriceMinor: t.originalPriceMinor ? t.originalPriceMinor.toString() : null,
    currency: t.currency,
    minAge: t.minAge,
    maxAge: t.maxAge,
    minQty: t.minQty,
    maxQty: t.maxQty,
    seatsConsumed: t.seatsConsumed,
    isDefault: t.isDefault,
    isActive: t.isActive,
    sortOrder: t.sortOrder,
  }));
  const startingTicket = getStartingTicketPrice(
    rawTicketTypes.map((t) => ({
      ...t,
      name: (t.name as Record<string, string> | string) ?? { en: 'Standard' },
      description: (t.description as Record<string, string> | string | null) ?? null,
    }))
  );
  const effectivePrice = startingTicket
    ? Number(startingTicket.priceMinor) / 100
    : (tour.priceAdult ?? tour.adultPrice ?? basePrice);

  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: baseUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: tour.destination?.name || 'Tours',
        item: tour.destination?.slug ? `${baseUrl}/destinations/${tour.destination.slug}` : `${baseUrl}/tours`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: title,
        item: `${baseUrl}/tours/${tour.slug}`,
      },
    ],
  };

  const validFaqList = faqItems
    .filter((f: any) => (f.question || f.q) && (f.answer || f.a))
    .map((f: any) => ({
      '@type': 'Question',
      name: String(f.question || f.q),
      acceptedAnswer: {
        '@type': 'Answer',
        text: String(f.answer || f.a),
      },
    }));

  const faqSchema = validFaqList.length > 0 ? {
    '@type': 'FAQPage',
    mainEntity: validFaqList,
  } : null;

  const touristTripSchema = {
    '@type': 'TouristTrip',
    name: title,
    description: description,
    image: allImages.length > 0 ? allImages : [`${baseUrl}/talago-hero-red-sea-desert.png`],
    touristType: ['Luxury', 'Adventure', 'Family', 'Couples'],
    offers: {
      '@type': 'Offer',
      price: effectivePrice,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: `${baseUrl}/tours/${tour.slug}`,
    },
    provider: {
      '@type': 'TravelAgency',
      name: 'TALAGO Tours',
      url: baseUrl,
    },
    ...(effectiveReviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: effectiveRatingAverage.toFixed(1),
            reviewCount: effectiveReviewCount,
            bestRating: '5',
            worstRating: '1',
          },
        }
      : {}),
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      touristTripSchema,
      breadcrumbSchema,
      ...(faqSchema ? [faqSchema] : []),
    ],
  };

  // Global payment method & marketplace modules settings from /admin/settings
  const [pmSetting, modulesSetting] = await Promise.all([
    prisma.systemSetting.findUnique({ where: { key: 'paymentMethods' } }),
    prisma.systemSetting.findUnique({ where: { key: 'modules' } }),
  ]);
  let paymentMethods = {
    allowPayOnArrival: true,
    allowFullOnline: true,
    allowDepositOnline: true,
    defaultDepositPercentage: 20,
    allowPaymentLink: true,
  };
  if (pmSetting?.value) {
    try {
      paymentMethods = { ...paymentMethods, ...JSON.parse(pmSetting.value) };
    } catch {
      // fallback to defaults
    }
  }

  let modules = {
    wishlist: true,
    showWishlistInNav: true,
    stickyMobileBookingBar: true,
    activityAtAGlance: true,
    facetedFilters: true,
  };
  if (modulesSetting?.value) {
    try {
      modules = { ...modules, ...JSON.parse(modulesSetting.value) };
    } catch {
      // fallback to defaults
    }
  }

  const effectiveAllowPayAtLocation = paymentMethods.allowPayOnArrival !== false;
  const effectiveAllowFullOnline = paymentMethods.allowFullOnline !== false;
  const effectiveAllowDeposit = paymentMethods.allowDepositOnline !== false && (tour.allowDeposit || (paymentMethods.defaultDepositPercentage ?? 0) > 0);
  const effectiveDepositPercentage = Number(tour.depositPercentage || paymentMethods.defaultDepositPercentage || 20);

  const effectivePickupTimes: string[] = Array.isArray(tour.pickupTimes) && tour.pickupTimes.length > 0
    ? tour.pickupTimes
    : (tour.pickupTime ? String(tour.pickupTime).split('|').map((t: string) => t.trim()).filter(Boolean) : []);

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TourDetailsClient
        tour={{
          id: tour.id,
          slug: tour.slug,
          title,
          description,
          basePrice,
          duration: tour.duration ?? `${tour.durationHours ?? 0}h`,
          durationHours: tour.durationHours ?? null,
          maxCapacity: tour.maxCapacity,
          ratingAverage: effectiveRatingAverage,
          ratingCount: effectiveReviewCount,
          category: tour.category,
          destination: tour.destination ?? { name: '', slug: '' },
          highlights: tour.highlights as string[],
          inclusions: tour.inclusions as string[],
          exclusions: tour.exclusions as string[],
          itinerary: safeParseItinerary(tour.itinerary),
          routeStops,
          whatToBring: String(tour.whatToBring ?? ''),
          pickupDescription: tour.pickupDescription,
          hotelPickupIncluded: tour.hotelPickupIncluded,
          pickupType: tour.pickupType || 'hotel',
          meetingPointName: tour.meetingPointName,
          meetingPointAddress: tour.meetingPointAddress,
          meetingPointLat: tour.meetingPointLat,
          meetingPointLng: tour.meetingPointLng,
          meetingPointLandmark: tour.meetingPointLandmark,
          meetingPointInstructions: tour.meetingPointInstructions,
          meetingPointMapUrl: tour.meetingPointMapUrl,
          meetingPointImageUrl: tour.meetingPointImageUrl,
          images: allImages,
          adultPrice: tour.priceAdult ?? tour.adultPrice ?? basePrice,
          childPrice: tour.priceChild ?? tour.childPrice ?? null,
          infantPrice: tour.infantPrice ?? null,
          pickupTime: tour.pickupTime,
          pickupTimes: effectivePickupTimes,
          cancellationPolicy: tour.cancellationPolicy,
          freeCancellationHours: tour.freeCancellationHours ?? 24,
          allowDeposit: effectiveAllowDeposit,
          depositPercentage: effectiveDepositPercentage,
          allowPayAtLocation: effectiveAllowPayAtLocation,
          allowFullOnline: effectiveAllowFullOnline,
          translations: tour.translations as Record<string, { title?: string; description?: string }>,
          requirements,
          accessibilityNotes,
          wheelchairAccessible,
          strollerAccessible,
          safetyGuidelines,
          faqItems,
          tourOptions,
          ageRestrictionsNotes: tour.ageRestrictionsNotes,
          instantConfirmation: tour.instantConfirmation ?? true,
          hasGuide: tour.hasGuide ?? null,
          guideLanguages: Array.isArray(tour.guideLanguages) ? (tour.guideLanguages as string[]) : [],
          cutoffHours: tour.cutoffHours ?? null,
          isNew: Boolean(tour.isNew),
          bookingQuestions: Array.isArray(tour.bookingQuestions) ? (tour.bookingQuestions as Array<Record<string, unknown>>) : [],
          ticketTypes: serializedTicketTypes,
        }}
        reviews={{ distribution, reviews, ratingAverage: effectiveRatingAverage, ratingCount: effectiveReviewCount }}
        relatedTours={relatedTours}
        modules={modules}
      />
    </main>
  );
}
