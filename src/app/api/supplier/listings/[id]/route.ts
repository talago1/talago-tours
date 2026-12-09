import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';

export const dynamic = 'force-dynamic';

const ALLOWED_VERTICALS = ['EXPERIENCE', 'STAY', 'TRANSFER', 'SERVICE'] as const;

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const [listing, destinations] = await Promise.all([
      prisma.tour.findFirst({
        where: { id: params.id, supplierId: profile.id },
        select: {
          id: true,
          slug: true,
          vertical: true,
          experienceType: true,
          stayType: true,
          verticalSpecs: true,
          type: true,
          status: true,
          confirmationMode: true,
          category: true,
          destinationId: true,
          basePriceMinor: true,
          adultPriceMinor: true,
          currency: true,
          durationHours: true,
          maxCapacity: true,
          coverImage: true,
          galleryImages: true,
          highlights: true,
          inclusions: true,
          exclusions: true,
          itinerary: true,
          tourOptions: true,
          bookingQuestions: true,
          hotelPickupIncluded: true,
          allowFullOnline: true,
          allowDeposit: true,
          depositPercentage: true,
          allowPayAtLocation: true,
          translations: true,
        },
      }),
      prisma.destination.findMany({
        where: { isVisible: true },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, countryCode: true },
      }),
    ]);

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    return NextResponse.json({ listing, destinations });
  } catch (err) {
    console.error('[GET /api/supplier/listings/[id]] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const existing = await prisma.tour.findFirst({
      where: { id: params.id, supplierId: profile.id },
      select: { id: true, translations: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const rawTranslations = (body.translations && typeof body.translations === 'object' ? body.translations : {}) as Record<string, any>;
    const enTrans = rawTranslations.en || {};
    const title = String(body.title || enTrans.title || '').trim();
    const description = String(body.description || enTrans.description || '').trim();
    const vertical = ALLOWED_VERTICALS.includes(body.vertical) ? body.vertical : 'EXPERIENCE';
    const type = body.type === 'PRIVATE' ? 'PRIVATE' : 'SHARED';
    const targetStatus = body.status === 'DRAFT' ? 'DRAFT' : 'PENDING_REVIEW';
    const basePriceUSD = Number(body.basePriceUSD ?? body.adultPrice ?? 0);

    if (targetStatus === 'PENDING_REVIEW' && (!title || !description || !isFinite(basePriceUSD) || basePriceUSD <= 0)) {
      return NextResponse.json({ error: 'Title, description, and positive price are required.' }, { status: 400 });
    }

    const highlights = Array.isArray(body.highlights)
      ? body.highlights.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];
    const inclusions = Array.isArray(body.inclusions)
      ? body.inclusions.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];
    const exclusions = Array.isArray(body.exclusions)
      ? body.exclusions.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];

    const prevTranslations = (existing.translations as Record<string, any> | null) || {};

    const updated = await prisma.tour.update({
      where: { id: params.id },
      data: {
        vertical: vertical === 'STAY' ? 'STAY' : 'EXPERIENCE',
        experienceType: body.experienceType ?? undefined,
        stayType: body.stayType ?? undefined,
        verticalSpecs: body.verticalSpecs && typeof body.verticalSpecs === 'object' ? body.verticalSpecs : undefined,
        type,
        status: targetStatus,
        confirmationMode: body.confirmationMode === 'REQUEST' ? 'REQUEST' : 'INSTANT',
        category: body.category ? String(body.category).trim() : vertical,
        destinationId: body.destinationId ? String(body.destinationId).trim() : null,
        basePriceMinor: Math.max(0, Math.round((isFinite(basePriceUSD) ? basePriceUSD : 0) * 100)),
        adultPriceMinor: Math.max(0, Math.round((isFinite(basePriceUSD) ? basePriceUSD : 0) * 100)),
        durationHours: Math.max(1, Number(body.durationHours || 1)),
        maxCapacity: Math.max(1, Number(body.maxCapacity || 10)),
        coverImage: body.coverImage ? String(body.coverImage).trim() : null,
        galleryImages: Array.isArray(body.galleryImages)
          ? body.galleryImages.map((u: unknown) => String(u).trim()).filter(Boolean)
          : [],
        highlights,
        inclusions,
        exclusions,
        itinerary: Array.isArray(body.itinerary) ? body.itinerary : undefined,
        tourOptions: Array.isArray(body.tourOptions) ? body.tourOptions : undefined,
        bookingQuestions: Array.isArray(body.bookingQuestions) ? body.bookingQuestions : undefined,
        hotelPickupIncluded: Boolean(body.hotelPickupIncluded ?? true),
        allowFullOnline: Boolean(body.allowFullOnline ?? true),
        allowDeposit: Boolean(body.allowDeposit ?? false),
        depositPercentage: Number(body.depositPercentage ?? 20),
        allowPayAtLocation: Boolean(body.allowPayAtLocation ?? true),
        translations: {
          ...prevTranslations,
          ...rawTranslations,
          en: {
            ...(prevTranslations.en || {}),
            ...enTrans,
            title: title || prevTranslations.en?.title || 'Untitled Draft',
            description,
            highlights,
            inclusions,
            exclusions,
          },
        },
      },
      select: { id: true, slug: true, status: true },
    });

    return NextResponse.json({ listing: updated, tour: updated });
  } catch (err) {
    console.error('[PATCH /api/supplier/listings/[id]] Error:', err);
    return NextResponse.json({ error: 'Failed to update listing' }, { status: 500 });
  }
}
