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
  cleaningFeeMinor?: bigint | null;
  securityDepositMinor?: bigint | null;
}>(stay: T) {
  return {
    ...stay,
    nightlyPriceMinor: stay.nightlyPriceMinor?.toString() ?? null,
    monthlyPriceMinor: stay.monthlyPriceMinor?.toString() ?? null,
    salePriceMinor: stay.salePriceMinor?.toString() ?? null,
    depositAmountMinor: stay.depositAmountMinor?.toString() ?? null,
    cleaningFeeMinor: stay.cleaningFeeMinor?.toString() ?? null,
    securityDepositMinor: stay.securityDepositMinor?.toString() ?? null,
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

export interface StayPropertyInput {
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
  areaSqm?: number | null;
  amenities?: string[];
  safetyFeatures?: string[];
  houseRules?: string[];
  checkInTime?: string;
  checkOutTime?: string;
  minNights?: number;
  maxNights?: number | null;
  instantConfirm?: boolean;
  purposeSpecs?: Record<string, unknown> | null;
  cancellationPolicyText?: string | null;
  currency?: string;
  nightlyPriceMinor?: bigint | null;
  monthlyPriceMinor?: bigint | null;
  salePriceMinor?: bigint | null;
  cleaningFeeMinor?: bigint;
  securityDepositMinor?: bigint;
  coverImage?: string | null;
  galleryImages?: string[];
  status?: StayListingStatus;
  translations?: Record<string, { title: string; summary?: string; description: string; seoTitle?: string; seoDescription?: string }>;
  units?: Array<{
    name: string;
    roomCategory?: string | null;
    roomSizeSqm?: number | null;
    bedConfig?: unknown;
    quantity?: number;
    maxGuests: number;
    maxAdults?: number;
    maxChildren?: number;
    mealPlan?: string | null;
    amenities?: string[];
    photos?: string[];
    nightlyPriceMinor?: bigint | null;
    monthlyPriceMinor?: bigint | null;
  }>;
}

export async function createStayProperty(input: StayPropertyInput) {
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
      areaSqm: input.areaSqm ?? null,
      amenities: input.amenities ?? [],
      safetyFeatures: input.safetyFeatures ?? [],
      houseRules: input.houseRules ?? [],
      checkInTime: input.checkInTime || '15:00',
      checkOutTime: input.checkOutTime || '11:00',
      minNights: input.minNights ?? 1,
      maxNights: input.maxNights ?? null,
      instantConfirm: input.instantConfirm ?? false,
      purposeSpecs: (input.purposeSpecs ?? undefined) as any,
      cancellationPolicyText: input.cancellationPolicyText ?? null,
      currency: (input.currency || 'USD').toUpperCase(),
      nightlyPriceMinor: input.nightlyPriceMinor ?? null,
      monthlyPriceMinor: input.monthlyPriceMinor ?? null,
      salePriceMinor: input.salePriceMinor ?? null,
      cleaningFeeMinor: input.cleaningFeeMinor ?? BigInt(0),
      securityDepositMinor: input.securityDepositMinor ?? BigInt(0),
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
          unitType: input.propertyType === 'HOTEL' ? 'ROOM_CATEGORY' : 'ENTIRE_UNIT',
          roomCategory: u.roomCategory ?? null,
          roomSizeSqm: u.roomSizeSqm ?? null,
          bedConfig: (u.bedConfig ?? undefined) as any,
          quantity: u.quantity ?? 1,
          maxGuests: u.maxGuests,
          maxAdults: u.maxAdults ?? u.maxGuests,
          maxChildren: u.maxChildren ?? 0,
          mealPlan: u.mealPlan ?? null,
          amenities: u.amenities ?? [],
          photos: u.photos ?? [],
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

export async function updateStayProperty(id: string, input: Partial<StayPropertyInput>) {
  const transEntries = Object.entries(input.translations || {});

  const updated = await prisma.$transaction(async (tx) => {
    const stay = await tx.stayProperty.update({
      where: { id },
      data: {
        ...(input.purpose ? { purpose: input.purpose } : {}),
        ...(input.propertyType ? { propertyType: input.propertyType } : {}),
        ...(input.destinationId !== undefined ? { destinationId: input.destinationId || null } : {}),
        ...(input.countryCode ? { countryCode: input.countryCode.toUpperCase() } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.addressVisibility ? { addressVisibility: input.addressVisibility } : {}),
        ...(input.bedrooms !== undefined ? { bedrooms: input.bedrooms } : {}),
        ...(input.bathrooms !== undefined ? { bathrooms: input.bathrooms } : {}),
        ...(input.beds !== undefined ? { beds: input.beds } : {}),
        ...(input.maxGuests !== undefined ? { maxGuests: input.maxGuests } : {}),
        ...(input.areaSqm !== undefined ? { areaSqm: input.areaSqm } : {}),
        ...(input.amenities ? { amenities: input.amenities } : {}),
        ...(input.safetyFeatures ? { safetyFeatures: input.safetyFeatures } : {}),
        ...(input.houseRules ? { houseRules: input.houseRules } : {}),
        ...(input.checkInTime ? { checkInTime: input.checkInTime } : {}),
        ...(input.checkOutTime ? { checkOutTime: input.checkOutTime } : {}),
        ...(input.minNights !== undefined ? { minNights: input.minNights } : {}),
        ...(input.maxNights !== undefined ? { maxNights: input.maxNights } : {}),
        ...(input.instantConfirm !== undefined ? { instantConfirm: input.instantConfirm } : {}),
        ...(input.purposeSpecs !== undefined ? { purposeSpecs: (input.purposeSpecs ?? undefined) as any } : {}),
        ...(input.cancellationPolicyText !== undefined ? { cancellationPolicyText: input.cancellationPolicyText } : {}),
        ...(input.currency ? { currency: input.currency.toUpperCase() } : {}),
        ...(input.nightlyPriceMinor !== undefined ? { nightlyPriceMinor: input.nightlyPriceMinor } : {}),
        ...(input.monthlyPriceMinor !== undefined ? { monthlyPriceMinor: input.monthlyPriceMinor } : {}),
        ...(input.salePriceMinor !== undefined ? { salePriceMinor: input.salePriceMinor } : {}),
        ...(input.cleaningFeeMinor !== undefined ? { cleaningFeeMinor: input.cleaningFeeMinor } : {}),
        ...(input.securityDepositMinor !== undefined ? { securityDepositMinor: input.securityDepositMinor } : {}),
        ...(input.coverImage !== undefined ? { coverImage: input.coverImage } : {}),
        ...(input.galleryImages ? { galleryImages: input.galleryImages } : {}),
        ...(input.status
          ? {
              status: input.status,
              publishedAt: input.status === 'PUBLISHED' ? new Date() : undefined,
              archivedAt: input.status === 'ARCHIVED' ? new Date() : null,
            }
          : {}),
      },
    });

    for (const [locale, val] of transEntries) {
      if (!val?.title && !val?.description) continue;
      await tx.stayTranslation.upsert({
        where: { stayId_locale: { stayId: id, locale: locale.toLowerCase() } },
        create: {
          stayId: id,
          locale: locale.toLowerCase(),
          title: val.title || '',
          summary: val.summary ?? null,
          description: val.description || '',
          seoTitle: val.seoTitle ?? null,
          seoDescription: val.seoDescription ?? null,
        },
        update: {
          title: val.title || '',
          summary: val.summary ?? null,
          description: val.description || '',
          seoTitle: val.seoTitle ?? null,
          seoDescription: val.seoDescription ?? null,
        },
      });
    }

    if (input.units) {
      await tx.stayUnit.deleteMany({ where: { stayId: id } });
      if (input.units.length > 0) {
        await tx.stayUnit.createMany({
          data: input.units.map((u) => ({
            stayId: id,
            name: u.name,
            unitType: stay.propertyType === 'HOTEL' ? 'ROOM_CATEGORY' : 'ENTIRE_UNIT',
            roomCategory: u.roomCategory ?? null,
            roomSizeSqm: u.roomSizeSqm ?? null,
            bedConfig: (u.bedConfig ?? undefined) as any,
            quantity: u.quantity ?? 1,
            maxGuests: u.maxGuests,
            maxAdults: u.maxAdults ?? u.maxGuests,
            maxChildren: u.maxChildren ?? 0,
            mealPlan: u.mealPlan ?? null,
            amenities: u.amenities ?? [],
            photos: u.photos ?? [],
            bedrooms: stay.bedrooms,
            bathrooms: stay.bathrooms,
            beds: stay.beds,
            nightlyPriceMinor: u.nightlyPriceMinor ?? null,
            monthlyPriceMinor: u.monthlyPriceMinor ?? null,
          })),
        });
      }
    }

    return stay;
  });

  return serializeStay(updated);
}
