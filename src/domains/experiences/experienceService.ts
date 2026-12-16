import {
  ExperienceAvailabilityMode,
  ExperiencePricingModel,
  ListingApprovalStatus,
  Prisma,
} from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { recordAuditLog } from '@/core/audit/auditLog';

export interface UpsertExperienceDraftInput {
  slug: string;
  supplierId?: string | null;
  actorId?: string | null;
  countryId?: string | null;
  regionId?: string | null;
  cityId?: string | null;
  destinationId?: string | null;
  category?: string;
  durationMinutes?: number;
  languages?: string[];
  highlights?: string[];
  inclusions?: string[];
  exclusions?: string[];
  requirements?: string[];
  restrictions?: string[];
  itineraryJson?: Prisma.InputJsonValue;
  meetingPoint?: string | null;
  pickupNotes?: string | null;
  cancellationPolicyText?: string | null;
  coverImage?: string | null;
  galleryImages?: string[];
  videoUrl?: string | null;
  pricingModel?: ExperiencePricingModel;
  availabilityMode?: ExperienceAvailabilityMode;
  currency?: string;
  basePriceMinor: bigint;
  childPriceMinor?: bigint | null;
  infantPriceMinor?: bigint | null;
  privatePriceMinor?: bigint | null;
  minGuests?: number;
  maxGuests?: number;
  bookingCutoffHours?: number;
  extrasJson?: Prisma.InputJsonValue;
  instantConfirm?: boolean;
  translation: {
    locale?: string;
    title: string;
    summary?: string | null;
    description: string;
    seoTitle?: string | null;
    seoDescription?: string | null;
  };
}

export async function createExperienceDraft(input: UpsertExperienceDraftInput) {
  const locale = (input.translation.locale || 'en').toLowerCase().trim();

  return prisma.experience.create({
    data: {
      slug: input.slug.trim().toLowerCase(),
      supplierId: input.supplierId ?? null,
      createdById: input.actorId ?? null,
      lastEditedById: input.actorId ?? null,
      countryId: input.countryId ?? null,
      regionId: input.regionId ?? null,
      cityId: input.cityId ?? null,
      destinationId: input.destinationId ?? null,
      category: input.category || 'TOURS',
      durationMinutes: input.durationMinutes ?? 180,
      languages: input.languages ?? ['en'],
      highlights: input.highlights ?? [],
      inclusions: input.inclusions ?? [],
      exclusions: input.exclusions ?? [],
      requirements: input.requirements ?? [],
      restrictions: input.restrictions ?? [],
      itineraryJson: input.itineraryJson ?? undefined,
      meetingPoint: input.meetingPoint ?? null,
      pickupNotes: input.pickupNotes ?? null,
      cancellationPolicyText: input.cancellationPolicyText ?? null,
      coverImage: input.coverImage ?? null,
      galleryImages: input.galleryImages ?? [],
      videoUrl: input.videoUrl ?? null,
      pricingModel: input.pricingModel ?? 'PER_PERSON',
      availabilityMode: input.availabilityMode ?? 'CAPACITY_TRACKED',
      currency: (input.currency || 'USD').toUpperCase(),
      basePriceMinor: input.basePriceMinor,
      childPriceMinor: input.childPriceMinor ?? null,
      infantPriceMinor: input.infantPriceMinor ?? null,
      privatePriceMinor: input.privatePriceMinor ?? null,
      minGuests: input.minGuests ?? 1,
      maxGuests: input.maxGuests ?? 20,
      bookingCutoffHours: input.bookingCutoffHours ?? 0,
      extrasJson: input.extrasJson ?? undefined,
      instantConfirm: input.instantConfirm ?? true,
      approvalStatus: 'DRAFT',
      translations: {
        create: {
          locale,
          title: input.translation.title.trim(),
          summary: input.translation.summary ?? null,
          description: input.translation.description.trim(),
          highlights: input.highlights ?? [],
          inclusions: input.inclusions ?? [],
          exclusions: input.exclusions ?? [],
          itineraryJson: input.itineraryJson ?? undefined,
          seoTitle: input.translation.seoTitle ?? null,
          seoDescription: input.translation.seoDescription ?? null,
        },
      },
    },
    include: { translations: true },
  });
}

export async function submitExperienceForApproval(params: {
  experienceId: string;
  supplierId?: string | null;
  actorId?: string | null;
}) {
  const existing = await prisma.experience.findUnique({
    where: { id: params.experienceId },
    select: { id: true, supplierId: true, approvalStatus: true },
  });

  if (!existing) throw new Error('Experience not found');
  if (params.supplierId && existing.supplierId !== params.supplierId) {
    throw new Error('Forbidden: supplier does not own this experience');
  }
  if (!['DRAFT', 'CHANGES_REQUESTED'].includes(existing.approvalStatus)) {
    throw new Error(`Cannot submit experience from status ${existing.approvalStatus}`);
  }

  const updated = await prisma.experience.update({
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
    action: 'EXPERIENCE_SUBMITTED',
    entityType: 'Experience',
    entityId: updated.id,
  });

  return updated;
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

export async function transitionExperienceApproval(params: {
  experienceId: string;
  targetStatus: ListingApprovalStatus;
  adminActorId?: string | null;
  reason?: string | null;
  requestedChanges?: string | null;
}) {
  const existing = await prisma.experience.findUnique({
    where: { id: params.experienceId },
    select: { id: true, approvalStatus: true },
  });

  if (!existing) throw new Error('Experience not found');
  const allowed = ALLOWED_ADMIN_TRANSITIONS[existing.approvalStatus] ?? [];
  if (!allowed.includes(params.targetStatus)) {
    throw new Error(
      `Invalid approval transition: ${existing.approvalStatus} -> ${params.targetStatus}`,
    );
  }

  const now = new Date();
  const updated = await prisma.experience.update({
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
    action: `EXPERIENCE_STATUS_${params.targetStatus}`,
    entityType: 'Experience',
    entityId: updated.id,
    metadata: {
      from: existing.approvalStatus,
      to: params.targetStatus,
      reason: params.reason ?? null,
    },
  });

  return updated;
}

export async function listPublishedExperiences(params?: {
  locale?: string;
  category?: string;
  destinationSlug?: string;
  query?: string;
  limit?: number;
}) {
  const locale = (params?.locale || 'en').toLowerCase();
  const limit = Math.min(Math.max(params?.limit ?? 24, 1), 100);

  const items = await prisma.experience.findMany({
    where: {
      approvalStatus: 'PUBLISHED',
      archivedAt: null,
      ...(params?.category ? { category: params.category } : {}),
      ...(params?.destinationSlug
        ? { destination: { slug: params.destinationSlug } }
        : {}),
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
      translations: {
        where: { locale: { in: [locale, 'en'] } },
      },
      destination: { select: { id: true, name: true, slug: true } },
      city: { select: { id: true, name: true, slug: true } },
      country: { select: { code: true, name: true } },
    },
  });

  return items.map((exp) => {
    const localized =
      exp.translations.find((t) => t.locale === locale) ??
      exp.translations.find((t) => t.locale === 'en') ??
      exp.translations[0] ??
      null;

    return {
      ...exp,
      basePriceMinor: exp.basePriceMinor.toString(),
      childPriceMinor: exp.childPriceMinor?.toString() ?? null,
      infantPriceMinor: exp.infantPriceMinor?.toString() ?? null,
      privatePriceMinor: exp.privatePriceMinor?.toString() ?? null,
      localized,
    };
  });
}

export async function getPublishedExperienceBySlug(slug: string, locale = 'en') {
  const exp = await prisma.experience.findFirst({
    where: {
      slug: slug.trim().toLowerCase(),
      approvalStatus: 'PUBLISHED',
      archivedAt: null,
    },
    include: {
      translations: {
        where: { locale: { in: [locale.toLowerCase(), 'en'] } },
      },
      scheduleSlots: {
        where: { isClosed: false },
        orderBy: { startTime: 'asc' },
      },
      destination: { select: { id: true, name: true, slug: true } },
      city: { select: { id: true, name: true, slug: true } },
      country: { select: { code: true, name: true } },
    },
  });

  if (!exp) return null;

  const localized =
    exp.translations.find((t) => t.locale === locale.toLowerCase()) ??
    exp.translations.find((t) => t.locale === 'en') ??
    exp.translations[0] ??
    null;

  return {
    ...exp,
    basePriceMinor: exp.basePriceMinor.toString(),
    childPriceMinor: exp.childPriceMinor?.toString() ?? null,
    infantPriceMinor: exp.infantPriceMinor?.toString() ?? null,
    privatePriceMinor: exp.privatePriceMinor?.toString() ?? null,
    scheduleSlots: exp.scheduleSlots.map((s) => ({
      ...s,
      priceOverrideMinor: s.priceOverrideMinor?.toString() ?? null,
    })),
    localized,
  };
}
