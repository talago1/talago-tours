import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';
import { validateListingVerticalSpec } from '@/utils/tourJsonSchemas';

export const dynamic = 'force-dynamic';

const ALLOWED_VERTICALS = ['EXPERIENCE', 'STAY', 'TRANSFER', 'SERVICE'] as const;

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [profile, destinations] = await Promise.all([
      prisma.supplierProfile.findUnique({ where: { userId: session.id } }),
      prisma.destination.findMany({
        where: { isVisible: true },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, countryCode: true },
      }),
    ]);

    return NextResponse.json({
      hasSupplierProfile: Boolean(profile),
      verificationStatus: profile?.verificationStatus ?? null,
      destinations,
    });
  } catch (err) {
    console.error('[GET /api/supplier/listings] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) {
      return NextResponse.json(
        { error: 'Please complete your Supplier Profile before submitting a listing.' },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const rawTranslations = (body.translations && typeof body.translations === 'object' ? body.translations : {}) as Record<string, any>;
    const enTrans = rawTranslations.en || {};
    const title = String(body.title || enTrans.title || '').trim();
    const description = String(body.description || enTrans.description || '').trim();
    const vertical = ALLOWED_VERTICALS.includes(body.vertical) ? body.vertical : 'EXPERIENCE';
    const type = body.type === 'PRIVATE' ? 'PRIVATE' : 'SHARED';
    const targetStatus = body.status === 'DRAFT' ? 'DRAFT' : 'PENDING_REVIEW';
    const category = body.category ? String(body.category).trim() : vertical;
    const destinationId = body.destinationId ? String(body.destinationId).trim() : null;
    const basePriceUSD = Number(body.basePriceUSD ?? body.adultPrice ?? 0);
    const durationHours = Math.max(1, Number(body.durationHours || 1));
    const maxCapacity = Math.max(1, Number(body.maxCapacity || 10));
    const coverImage = body.coverImage ? String(body.coverImage).trim() : null;
    const galleryImages = Array.isArray(body.galleryImages)
      ? body.galleryImages.map((u: unknown) => String(u).trim()).filter(Boolean)
      : [];
    const highlights = Array.isArray(body.highlights)
      ? body.highlights.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];
    const inclusions = Array.isArray(body.inclusions)
      ? body.inclusions.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];
    const exclusions = Array.isArray(body.exclusions)
      ? body.exclusions.map((x: unknown) => String(x).trim()).filter(Boolean)
      : [];
    const verticalSpecs = body.verticalSpecs && typeof body.verticalSpecs === 'object' ? body.verticalSpecs : undefined;
    if (verticalSpecs) {
      const specResult = validateListingVerticalSpec(
        vertical === 'STAY' ? 'STAY' : 'EXPERIENCE',
        verticalSpecs
      );
      if (!specResult.success) {
        return NextResponse.json(
          { error: 'Invalid listing vertical specification', details: specResult.error.flatten() },
          { status: 400 }
        );
      }
    }

    if (targetStatus === 'PENDING_REVIEW' && (!title || !description || !isFinite(basePriceUSD) || basePriceUSD <= 0)) {
      return NextResponse.json(
        { error: 'Title, English description, and a valid positive price are required before submitting for approval.' },
        { status: 400 }
      );
    }

    const baseSlug = slugify(title || 'draft-listing') || 'listing';
    const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;

    const tour = await prisma.tour.create({
      data: {
        slug: uniqueSlug,
        vertical: vertical === 'STAY' ? 'STAY' : 'EXPERIENCE',
        experienceType: body.experienceType ?? (vertical === 'TRANSFER' ? 'TRANSFER' : vertical === 'SERVICE' ? 'SERVICE' : vertical === 'STAY' ? null : 'TOUR'),
        stayType: body.stayType ?? (vertical === 'STAY' ? 'HOTEL' : null),
        verticalSpecs,
        supplierId: profile.id,
        type,
        status: targetStatus,
        confirmationMode: body.confirmationMode === 'REQUEST' ? 'REQUEST' : 'INSTANT',
        basePriceMinor: Math.max(0, Math.round((isFinite(basePriceUSD) ? basePriceUSD : 0) * 100)),
        adultPriceMinor: Math.max(0, Math.round((isFinite(basePriceUSD) ? basePriceUSD : 0) * 100)),
        durationHours,
        maxCapacity,
        destinationId: destinationId || undefined,
        countryCode: profile.countryCode,
        city: profile.city || undefined,
        coverImage,
        galleryImages,
        category,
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
        operatorName: profile.companyName,
        operatorEmail: profile.contactEmail,
        operatorPhone: profile.contactPhone,
        translations: {
          ...rawTranslations,
          en: {
            ...enTrans,
            title: title || 'Untitled Draft',
            description,
            highlights,
            inclusions,
            exclusions,
          },
        },
      },
      select: {
        id: true,
        slug: true,
        status: true,
        vertical: true,
      },
    });

    return NextResponse.json({ listing: tour, tour }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/supplier/listings] Error:', err);
    return NextResponse.json({ error: 'Failed to submit listing' }, { status: 500 });
  }
}
