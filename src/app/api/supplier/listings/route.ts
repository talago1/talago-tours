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
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const vertical = ALLOWED_VERTICALS.includes(body.vertical) ? body.vertical : 'EXPERIENCE';
    const type = body.type === 'PRIVATE' ? 'PRIVATE' : 'SHARED';
    const category = body.category ? String(body.category).trim() : vertical;
    const destinationId = body.destinationId ? String(body.destinationId).trim() : null;
    const basePriceUSD = Number(body.basePriceUSD || 0);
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

    if (!title || !description || !isFinite(basePriceUSD) || basePriceUSD <= 0) {
      return NextResponse.json(
        { error: 'Title, English description, and a valid positive price are required.' },
        { status: 400 }
      );
    }

    const baseSlug = slugify(title) || 'listing';
    const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;

    const tour = await prisma.tour.create({
      data: {
        slug: uniqueSlug,
        vertical,
        verticalSpecs,
        supplierId: profile.id,
        type,
        status: 'PENDING_REVIEW',
        basePriceUSD,
        basePrice: basePriceUSD,
        adultPrice: basePriceUSD,
        priceAdult: basePriceUSD,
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
        hotelPickupIncluded: Boolean(body.hotelPickupIncluded ?? true),
        allowPayAtLocation: Boolean(body.allowPayAtLocation ?? true),
        operatorName: profile.companyName,
        operatorEmail: profile.contactEmail,
        operatorPhone: profile.contactPhone,
        translations: {
          en: {
            title,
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

    return NextResponse.json({ listing: tour }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/supplier/listings] Error:', err);
    return NextResponse.json({ error: 'Failed to submit listing' }, { status: 500 });
  }
}
