import { StayListingStatus, StayPropertyType, StayPurpose } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { parseSettingValue } from '@/lib/systemSettings';

export async function isStaysModuleEnabled(): Promise<boolean> {
  try {
    const setting = await prisma.systemSetting.findUnique({ where: { key: 'modules' } });
    if (!setting) return true;
    const parsed = parseSettingValue<Record<string, unknown>>(setting.value, {});
    if (typeof parsed.stays === 'boolean') return parsed.stays;
    return true;
  } catch {
    return true;
  }
}

function serializeStay<T extends {
  nightlyPriceMinor?: bigint | null;
  monthlyPriceMinor?: bigint | null;
  salePriceMinor?: bigint | null;
  depositAmountMinor?: bigint | null;
}>(stay: T) {
  return {
    ...stay,
    nightlyPriceMinor: stay.nightlyPriceMinor?.toString() ?? null,
    monthlyPriceMinor: stay.monthlyPriceMinor?.toString() ?? null,
    salePriceMinor: stay.salePriceMinor?.toString() ?? null,
    depositAmountMinor: stay.depositAmountMinor?.toString() ?? null,
  };
}

export async function listPublishedStays(params?: {
  locale?: string;
  purpose?: StayPurpose;
  propertyType?: StayPropertyType;
  destinationSlug?: string;
  query?: string;
  limit?: number;
}) {
  const locale = (params?.locale || 'en').toLowerCase();
  const limit = Math.min(Math.max(params?.limit ?? 48, 1), 100);

  const items = await prisma.stayProperty.findMany({
    where: {
      status: 'PUBLISHED',
      archivedAt: null,
      ...(params?.purpose ? { purpose: params.purpose } : {}),
      ...(params?.propertyType ? { propertyType: params.propertyType } : {}),
      ...(params?.destinationSlug ? { destination: { slug: params.destinationSlug } } : {}),
      ...(params?.query
        ? {
            translations: {
              some: {
                OR: [
                  { title: { contains: params.query, mode: 'insensitive' } },
                  { description: { contains: params.query, mode: 'insensitive' } },
                ],
              },
            },
          }
        : {}),
    },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    take: limit,
    include: {
      translations: { where: { locale: { in: [locale, 'en'] } } },
      destination: { select: { id: true, name: true, slug: true, countryCode: true } },
    },
  });

  return items.map((stay) => {
    const localized =
      stay.translations.find((t) => t.locale === locale) ??
      stay.translations.find((t) => t.locale === 'en') ??
      stay.translations[0] ??
      null;
    return { ...serializeStay(stay), localized };
  });
}

export async function getPublishedStayBySlug(slug: string, locale = 'en') {
  const stay = await prisma.stayProperty.findFirst({
    where: { slug: slug.trim().toLowerCase(), status: 'PUBLISHED', archivedAt: null },
    include: {
      translations: { where: { locale: { in: [locale.toLowerCase(), 'en'] } } },
      units: { where: { isActive: true }, orderBy: { createdAt: 'asc' } },
      destination: { select: { id: true, name: true, slug: true, countryCode: true } },
    },
  });

  if (!stay) return null;
  const localized =
    stay.translations.find((t) => t.locale === locale.toLowerCase()) ??
    stay.translations.find((t) => t.locale === 'en') ??
    stay.translations[0] ??
    null;

  return {
    ...serializeStay(stay),
    units: stay.units.map((u) => ({
      ...u,
      nightlyPriceMinor: u.nightlyPriceMinor?.toString() ?? null,
      monthlyPriceMinor: u.monthlyPriceMinor?.toString() ?? null,
    })),
    localized,
  };
}

export async function createStayProperty(input: {
  slug: string;
  purpose: StayPurpose;
  propertyType?: StayPropertyType;
  destinationId?: string | null;
  countryCode?: string;
  city?: string | null;
  address?: string | null;
  addressVisibility?: string;
  bedrooms?: number;
  bathrooms?: number;
  beds?: number;
  maxGuests?: number;
  amenities?: string[];
  houseRules?: string[];
  cancellationPolicyText?: string | null;
  currency?: string;
  nightlyPriceMinor?: bigint | null;
  monthlyPriceMinor?: bigint | null;
  salePriceMinor?: bigint | null;
  coverImage?: string | null;
  galleryImages?: string[];
  status?: StayListingStatus;
  translations?: Record<string, { title: string; summary?: string; description: string; seoTitle?: string; seoDescription?: string }>;
  units?: Array<{ name: string; maxGuests: number; nightlyPriceMinor?: bigint | null; monthlyPriceMinor?: bigint | null }>;
}) {
  const transEntries = Object.entries(input.translations || {});
  const unitsList =
    input.units && input.units.length > 0
      ? input.units
      : [
          {
            name: input.propertyType === 'HOTEL' ? 'Standard Room' : 'Main Unit',
            maxGuests: input.maxGuests ?? 2,
            nightlyPriceMinor: input.nightlyPriceMinor ?? null,
            monthlyPriceMinor: input.monthlyPriceMinor ?? null,
          },
        ];

  const created = await prisma.stayProperty.create({
    data: {
      slug: input.slug.trim().toLowerCase(),
      purpose: input.purpose,
      propertyType: input.propertyType ?? 'APARTMENT',
      destinationId: input.destinationId ?? null,
      countryCode: (input.countryCode || 'EG').toUpperCase(),
      city: input.city ?? null,
      address: input.address ?? null,
      addressVisibility: input.addressVisibility || 'CITY_ONLY',
      bedrooms: input.bedrooms ?? 1,
      bathrooms: input.bathrooms ?? 1,
      beds: input.beds ?? 1,
      maxGuests: input.maxGuests ?? 2,
      amenities: input.amenities ?? [],
      houseRules: input.houseRules ?? [],
      cancellationPolicyText: input.cancellationPolicyText ?? null,
      currency: (input.currency || 'USD').toUpperCase(),
      nightlyPriceMinor: input.nightlyPriceMinor ?? null,
      monthlyPriceMinor: input.monthlyPriceMinor ?? null,
      salePriceMinor: input.salePriceMinor ?? null,
      coverImage: input.coverImage ?? null,
      galleryImages: input.galleryImages ?? [],
      status: input.status ?? 'PUBLISHED',
      publishedAt: (input.status ?? 'PUBLISHED') === 'PUBLISHED' ? new Date() : null,
      translations: {
        create: transEntries.map(([locale, val]) => ({
          locale: locale.toLowerCase(),
          title: val.title,
          summary: val.summary ?? null,
          description: val.description,
          seoTitle: val.seoTitle ?? null,
          seoDescription: val.seoDescription ?? null,
        })),
      },
      units: {
        create: unitsList.map((u) => ({
          name: u.name,
          maxGuests: u.maxGuests,
          bedrooms: input.bedrooms ?? 1,
          bathrooms: input.bathrooms ?? 1,
          beds: input.beds ?? 1,
          nightlyPriceMinor: u.nightlyPriceMinor ?? null,
          monthlyPriceMinor: u.monthlyPriceMinor ?? null,
        })),
      },
    },
  });

  return serializeStay(created);
}
