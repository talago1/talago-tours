import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/core/auth/rbac';
import { parseMoneyToMinor } from '@/core/money/money';
import { createExperienceDraft } from '@/domains/experiences/experienceService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requirePermission(request, 'listings.review');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const status = request.nextUrl.searchParams.get('status') || undefined;
  const items = await prisma.experience.findMany({
    where: {
      archivedAt: null,
      ...(status ? { approvalStatus: status as never } : {}),
    },
    orderBy: { updatedAt: 'desc' },
    take: 100,
    include: {
      translations: { where: { locale: 'en' }, take: 1 },
      supplier: { select: { id: true, businessName: true } },
      destination: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({
    experiences: items.map((e) => ({
      ...e,
      basePriceMinor: e.basePriceMinor.toString(),
      childPriceMinor: e.childPriceMinor?.toString() ?? null,
      infantPriceMinor: e.infantPriceMinor?.toString() ?? null,
      privatePriceMinor: e.privatePriceMinor?.toString() ?? null,
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, 'listings.review');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const currency = (body?.currency || 'USD').toUpperCase();
    const basePriceMinor = parseMoneyToMinor(body?.basePrice ?? '0', currency);

    const created = await createExperienceDraft({
      slug: String(body.slug),
      supplierId: body.supplierId ?? null,
      actorId: auth.userId,
      countryId: body.countryId ?? null,
      regionId: body.regionId ?? null,
      cityId: body.cityId ?? null,
      destinationId: body.destinationId ?? null,
      category: body.category,
      durationMinutes: body.durationMinutes ? Number(body.durationMinutes) : 180,
      languages: Array.isArray(body.languages) ? body.languages : ['en'],
      highlights: Array.isArray(body.highlights) ? body.highlights : [],
      inclusions: Array.isArray(body.inclusions) ? body.inclusions : [],
      exclusions: Array.isArray(body.exclusions) ? body.exclusions : [],
      requirements: Array.isArray(body.requirements) ? body.requirements : [],
      restrictions: Array.isArray(body.restrictions) ? body.restrictions : [],
      itineraryJson: body.itineraryJson,
      meetingPoint: body.meetingPoint ?? null,
      pickupNotes: body.pickupNotes ?? null,
      cancellationPolicyText: body.cancellationPolicyText ?? null,
      coverImage: body.coverImage ?? null,
      galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : [],
      videoUrl: body.videoUrl ?? null,
      pricingModel: body.pricingModel,
      availabilityMode: body.availabilityMode,
      currency,
      basePriceMinor,
      childPriceMinor:
        body.childPrice !== undefined && body.childPrice !== null
          ? parseMoneyToMinor(body.childPrice, currency)
          : null,
      infantPriceMinor:
        body.infantPrice !== undefined && body.infantPrice !== null
          ? parseMoneyToMinor(body.infantPrice, currency)
          : null,
      privatePriceMinor:
        body.privatePrice !== undefined && body.privatePrice !== null
          ? parseMoneyToMinor(body.privatePrice, currency)
          : null,
      minGuests: body.minGuests ? Number(body.minGuests) : 1,
      maxGuests: body.maxGuests ? Number(body.maxGuests) : 20,
      bookingCutoffHours: body.bookingCutoffHours ? Number(body.bookingCutoffHours) : 0,
      extrasJson: body.extrasJson,
      instantConfirm: body.instantConfirm !== false,
      translation: {
        locale: 'en',
        title: String(body.title || ''),
        summary: body.summary ?? null,
        description: String(body.description || ''),
        seoTitle: body.seoTitle ?? null,
        seoDescription: body.seoDescription ?? null,
      },
    });

    return NextResponse.json(
      {
        experience: {
          ...created,
          basePriceMinor: created.basePriceMinor.toString(),
          childPriceMinor: created.childPriceMinor?.toString() ?? null,
          infantPriceMinor: created.infantPriceMinor?.toString() ?? null,
          privatePriceMinor: created.privatePriceMinor?.toString() ?? null,
        },
      },
      { status: 201 },
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create experience';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
