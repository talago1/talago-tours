import {
  ListingApprovalStatus,
  StayPropertyType,
  StayPurpose,
} from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { recordAuditLog } from '@/core/audit/auditLog';

export interface CreateStayDraftInput {
  slug: string;
  supplierId?: string | null;
  actorId?: string | null;
  purpose: StayPurpose;
  propertyType?: StayPropertyType;
  countryId?: string | null;
  regionId?: string | null;
  cityId?: string | null;
  destinationId?: string | null;
  address?: string | null;
  addressVisibility?: string;
  bedrooms?: number;
  bathrooms?: number;
  beds?: number;
  maxGuests?: number;
  amenities?: string[];
  facilities?: string[];
  houseRules?: string[];
  checkInTime?: string;
  checkOutTime?: string;
  minNights?: number;
  maxNights?: number | null;
  rentalTermMonths?: number | null;
  cancellationPolicyText?: string | null;
  currency?: string;
  nightlyPriceMinor?: bigint | null;
  monthlyPriceMinor?: bigint | null;
  salePriceMinor?: bigint | null;
  depositAmountMinor?: bigint | null;
  coverImage?: string | null;
  galleryImages?: string[];
  instantConfirm?: boolean;
  translation: {
    locale?: string;
    title: string;
    summary?: string | null;
    description: string;
    houseRulesText?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
  };
  units?: Array<{
    name: string;
    unitType?: string;
    quantity?: number;
    maxGuests?: number;
    bedrooms?: number;
    bathrooms?: number;
    beds?: number;
    nightlyPriceMinor?: bigint | null;
    monthlyPriceMinor?: bigint | null;
  }>;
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

export async function createStayDraft(input: CreateStayDraftInput) {
  const locale = (input.translation.locale || 'en').toLowerCase().trim();
  const defaultUnits =
    input.units && input.units.length > 0
      ? input.units
      : [
          {
            name: 'Main Property',
            unitType: 'ENTIRE_UNIT',
            quantity: 1,
            maxGuests: input.maxGuests ?? 2,
            bedrooms: input.bedrooms ?? 1,
            bathrooms: input.bathrooms ?? 1,
            beds: input.beds ?? 1,
            nightlyPriceMinor: input.nightlyPriceMinor ?? null,
            monthlyPriceMinor: input.monthlyPriceMinor ?? null,
          },
        ];

  const created = await prisma.stayProperty.create({
    data: {
      slug: input.slug.trim().toLowerCase(),
      supplierId: input.supplierId ?? null,
      createdById: input.actorId ?? null,
      lastEditedById: input.actorId ?? null,
      purpose: input.purpose,
      propertyType: input.propertyType ?? 'APARTMENT',
      countryId: input.countryId ?? null,
      regionId: input.regionId ?? null,
      cityId: input.cityId ?? null,
      destinationId: input.destinationId ?? null,
      address: input.address ?? null,
      addressVisibility: input.addressVisibility || 'CITY_ONLY',
      bedrooms: input.bedrooms ?? 1,
      bathrooms: input.bathrooms ?? 1,
      beds: input.beds ?? 1,
      maxGuests: input.maxGuests ?? 2,
      amenities: input.amenities ?? [],
      facilities: input.facilities ?? [],
      houseRules: input.houseRules ?? [],
      checkInTime: input.checkInTime || '15:00',
      checkOutTime: input.checkOutTime || '11:00',
      minNights: input.minNights ?? 1,
      maxNights: input.maxNights ?? null,
      rentalTermMonths: input.rentalTermMonths ?? null,
      cancellationPolicyText: input.cancellationPolicyText ?? null,
      currency: (input.currency || 'USD').toUpperCase(),
      nightlyPriceMinor: input.nightlyPriceMinor ?? null,
      monthlyPriceMinor: input.monthlyPriceMinor ?? null,
      salePriceMinor: input.salePriceMinor ?? null,
      depositAmountMinor: input.depositAmountMinor ?? null,
      coverImage: input.coverImage ?? null,
      galleryImages: input.galleryImages ?? [],
      instantConfirm: input.instantConfirm ?? false,
      approvalStatus: 'DRAFT',
      translations: {
        create: {
          locale,
          title: input.translation.title.trim(),
          summary: input.translation.summary ?? null,
          description: input.translation.description.trim(),
          houseRulesText: input.translation.houseRulesText ?? null,
          seoTitle: input.translation.seoTitle ?? null,
          seoDescription: input.translation.seoDescription ?? null,
        },
      },
      units: {
        create: defaultUnits.map((u) => ({
          name: u.name,
          unitType: u.unitType || 'ENTIRE_UNIT',
          quantity: u.quantity ?? 1,
          maxGuests: u.maxGuests ?? input.maxGuests ?? 2,
          bedrooms: u.bedrooms ?? input.bedrooms ?? 1,
          bathrooms: u.bathrooms ?? input.bathrooms ?? 1,
          beds: u.beds ?? input.beds ?? 1,
          nightlyPriceMinor: u.nightlyPriceMinor ?? null,
          monthlyPriceMinor: u.monthlyPriceMinor ?? null,
        })),
      },
    },
    include: { translations: true, units: true },
  });

  return {
    ...serializeStay(created),
    units: created.units.map((u) => ({
      ...u,
      nightlyPriceMinor: u.nightlyPriceMinor?.toString() ?? null,
      monthlyPriceMinor: u.monthlyPriceMinor?.toString() ?? null,
    })),
  };
}

export async function submitStayForApproval(params: {
  stayId: string;
  supplierId?: string | null;
  actorId?: string | null;
}) {
  const existing = await prisma.stayProperty.findUnique({
    where: { id: params.stayId },
    select: { id: true, supplierId: true, approvalStatus: true },
  });

  if (!existing) throw new Error('Stay property not found');
  if (params.supplierId && existing.supplierId !== params.supplierId) {
    throw new Error('Forbidden: supplier does not own this property');
  }
  if (!['DRAFT', 'CHANGES_REQUESTED'].includes(existing.approvalStatus)) {
    throw new Error(`Cannot submit stay from status ${existing.approvalStatus}`);
  }

  const updated = await prisma.stayProperty.update({
    where: { id: existing.id },
    data: {
      approvalStatus: 'SUBMITTED',
      submittedAt: new Date(),
      lastEditedById: params.actorId ?? null,
    },
  });

  await recordAuditLog({
    actorId: params.actorId ?? null,
    actorType: params.supplierId ? 'SUPPLIER' : 'ADMIN',
    action: 'STAY_SUBMITTED',
    entityType: 'StayProperty',
    entityId: updated.id,
  });

  return serializeStay(updated);
}

const ALLOWED_ADMIN_TRANSITIONS: Record<ListingApprovalStatus, ListingApprovalStatus[]> = {
  DRAFT: ['UNDER_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED'],
  SUBMITTED: ['UNDER_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'REJECTED'],
  UNDER_REVIEW: ['CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'REJECTED'],
  CHANGES_REQUESTED: ['UNDER_REVIEW', 'APPROVED', 'PUBLISHED', 'REJECTED', 'ARCHIVED'],
  APPROVED: ['PUBLISHED', 'PAUSED', 'REJECTED', 'ARCHIVED'],
  PUBLISHED: ['PAUSED', 'ARCHIVED', 'CHANGES_REQUESTED', 'REJECTED'],
  REJECTED: ['UNDER_REVIEW', 'ARCHIVED'],
  PAUSED: ['PUBLISHED', 'ARCHIVED'],
  ARCHIVED: ['DRAFT'],
};

export async function transitionStayApproval(params: {
  stayId: string;
  targetStatus: ListingApprovalStatus;
  adminActorId?: string | null;
  reason?: string | null;
  requestedChanges?: string | null;
}) {
  const existing = await prisma.stayProperty.findUnique({
    where: { id: params.stayId },
    select: { id: true, approvalStatus: true },
  });

  if (!existing) throw new Error('Stay property not found');
  const allowed = ALLOWED_ADMIN_TRANSITIONS[existing.approvalStatus] ?? [];
  if (!allowed.includes(params.targetStatus)) {
    throw new Error(
      `Invalid approval transition: ${existing.approvalStatus} -> ${params.targetStatus}`,
    );
  }

  const now = new Date();
  const updated = await prisma.stayProperty.update({
    where: { id: existing.id },
    data: {
      approvalStatus: params.targetStatus,
      reviewedById: params.adminActorId ?? 'admin',
      reviewedAt: now,
      ...(params.targetStatus === 'APPROVED' ? { approvedAt: now } : {}),
      ...(params.targetStatus === 'PUBLISHED'
        ? { approvedAt: now, publishedAt: now }
        : {}),
      ...(params.targetStatus === 'REJECTED'
        ? { rejectionReason: params.reason ?? null }
        : {}),
      ...(params.targetStatus === 'CHANGES_REQUESTED'
        ? { requestedChanges: params.requestedChanges ?? params.reason ?? null }
        : {}),
      ...(params.targetStatus === 'ARCHIVED' ? { archivedAt: now } : {}),
    },
  });

  await recordAuditLog({
    actorId: params.adminActorId ?? null,
    actorType: 'ADMIN',
    action: `STAY_STATUS_${params.targetStatus}`,
    entityType: 'StayProperty',
    entityId: updated.id,
    metadata: {
      from: existing.approvalStatus,
      to: params.targetStatus,
      reason: params.reason ?? null,
    },
  });

  return serializeStay(updated);
}

export async function listPublishedStays(params?: {
  locale?: string;
  purpose?: StayPurpose;
  propertyType?: StayPropertyType;
  destinationSlug?: string;
  guests?: number;
  query?: string;
  limit?: number;
}) {
  const locale = (params?.locale || 'en').toLowerCase();
  const limit = Math.min(Math.max(params?.limit ?? 24, 1), 100);

  const items = await prisma.stayProperty.findMany({
    where: {
      approvalStatus: 'PUBLISHED',
      archivedAt: null,
      ...(params?.purpose ? { purpose: params.purpose } : {}),
      ...(params?.propertyType ? { propertyType: params.propertyType } : {}),
      ...(params?.guests ? { maxGuests: { gte: params.guests } } : {}),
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
      destination: { select: { id: true, name: true, slug: true } },
      city: { select: { id: true, name: true, slug: true } },
      country: { select: { code: true, name: true } },
    },
  });

  return items.map((stay) => {
    const localized =
      stay.translations.find((t) => t.locale === locale) ??
      stay.translations.find((t) => t.locale === 'en') ??
      stay.translations[0] ??
      null;

    return {
      ...serializeStay(stay),
      localized,
    };
  });
}

export async function getPublishedStayBySlug(slug: string, locale = 'en') {
  const stay = await prisma.stayProperty.findFirst({
    where: {
      slug: slug.trim().toLowerCase(),
      approvalStatus: 'PUBLISHED',
      archivedAt: null,
    },
    include: {
      translations: { where: { locale: { in: [locale.toLowerCase(), 'en'] } } },
      units: { where: { isActive: true }, orderBy: { createdAt: 'asc' } },
      destination: { select: { id: true, name: true, slug: true } },
      city: { select: { id: true, name: true, slug: true } },
      country: { select: { code: true, name: true } },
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
