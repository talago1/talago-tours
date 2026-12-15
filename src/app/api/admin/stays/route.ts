import { NextRequest, NextResponse } from 'next/server';
import { StayPurpose } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/core/auth/rbac';
import { parseMoneyToMinor } from '@/core/money/money';
import { createStayDraft } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requirePermission(request, 'listings.review');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const status = request.nextUrl.searchParams.get('status') || undefined;
  const items = await prisma.stayProperty.findMany({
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
    stays: items.map((s) => ({
      ...s,
      nightlyPriceMinor: s.nightlyPriceMinor?.toString() ?? null,
      monthlyPriceMinor: s.monthlyPriceMinor?.toString() ?? null,
      salePriceMinor: s.salePriceMinor?.toString() ?? null,
      depositAmountMinor: s.depositAmountMinor?.toString() ?? null,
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
    const purpose = (body?.purpose || 'SHORT_TERM_STAY') as StayPurpose;

    const stay = await createStayDraft({
      slug: String(body.slug),
      supplierId: body.supplierId ?? null,
      actorId: auth.userId,
      purpose,
      propertyType: body.propertyType,
      countryId: body.countryId ?? null,
      regionId: body.regionId ?? null,
      cityId: body.cityId ?? null,
      destinationId: body.destinationId ?? null,
      address: body.address ?? null,
      addressVisibility: body.addressVisibility,
      bedrooms: body.bedrooms ? Number(body.bedrooms) : 1,
      bathrooms: body.bathrooms ? Number(body.bathrooms) : 1,
      beds: body.beds ? Number(body.beds) : 1,
      maxGuests: body.maxGuests ? Number(body.maxGuests) : 2,
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
      facilities: Array.isArray(body.facilities) ? body.facilities : [],
      houseRules: Array.isArray(body.houseRules) ? body.houseRules : [],
      minNights: body.minNights ? Number(body.minNights) : 1,
      maxNights: body.maxNights ? Number(body.maxNights) : null,
      rentalTermMonths: body.rentalTermMonths ? Number(body.rentalTermMonths) : null,
      cancellationPolicyText: body.cancellationPolicyText ?? null,
      currency,
      nightlyPriceMinor:
        body.nightlyPrice !== undefined && body.nightlyPrice !== null
          ? parseMoneyToMinor(body.nightlyPrice, currency)
          : null,
      monthlyPriceMinor:
        body.monthlyPrice !== undefined && body.monthlyPrice !== null
          ? parseMoneyToMinor(body.monthlyPrice, currency)
          : null,
      salePriceMinor:
        body.salePrice !== undefined && body.salePrice !== null
          ? parseMoneyToMinor(body.salePrice, currency)
          : null,
      depositAmountMinor:
        body.depositAmount !== undefined && body.depositAmount !== null
          ? parseMoneyToMinor(body.depositAmount, currency)
          : null,
      coverImage: body.coverImage ?? null,
      galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : [],
      instantConfirm: Boolean(body.instantConfirm),
      translation: {
        locale: 'en',
        title: String(body.title || ''),
        summary: body.summary ?? null,
        description: String(body.description || ''),
        seoTitle: body.seoTitle ?? null,
        seoDescription: body.seoDescription ?? null,
      },
    });

    return NextResponse.json({ stay }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create stay property';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
