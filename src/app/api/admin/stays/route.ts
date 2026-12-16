import { NextRequest, NextResponse } from 'next/server';
import { StayListingStatus, StayPropertyType, StayPurpose } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { isAdminRequest } from '@/utils/adminAuth';
import { parseMoneyToMinor } from '@/core/money/money';
import { createStayProperty } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const stays = await prisma.stayProperty.findMany({
    where: { archivedAt: null },
    orderBy: { updatedAt: 'desc' },
    include: {
      translations: { where: { locale: 'en' }, take: 1 },
      destination: { select: { id: true, name: true, slug: true, countryCode: true } },
    },
  });

  return NextResponse.json({
    stays: stays.map((s) => ({
      ...s,
      nightlyPriceMinor: s.nightlyPriceMinor?.toString() ?? null,
      monthlyPriceMinor: s.monthlyPriceMinor?.toString() ?? null,
      salePriceMinor: s.salePriceMinor?.toString() ?? null,
      depositAmountMinor: s.depositAmountMinor?.toString() ?? null,
    })),
  });
}

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const currency = (body?.currency || 'USD').toUpperCase();
    const purpose = (body?.purpose || 'SHORT_TERM_STAY') as StayPurpose;

    const stay = await createStayProperty({
      slug: String(body.slug),
      purpose,
      propertyType: (body.propertyType || 'APARTMENT') as StayPropertyType,
      destinationId: body.destinationId || null,
      countryCode: body.countryCode || 'EG',
      city: body.city || null,
      address: body.address || null,
      addressVisibility: body.addressVisibility || 'CITY_ONLY',
      bedrooms: body.bedrooms ? Number(body.bedrooms) : 1,
      bathrooms: body.bathrooms ? Number(body.bathrooms) : 1,
      beds: body.beds ? Number(body.beds) : 1,
      maxGuests: body.maxGuests ? Number(body.maxGuests) : 2,
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
      houseRules: Array.isArray(body.houseRules) ? body.houseRules : [],
      cancellationPolicyText: body.cancellationPolicyText || null,
      currency,
      nightlyPriceMinor: body.nightlyPrice ? parseMoneyToMinor(body.nightlyPrice, currency) : null,
      monthlyPriceMinor: body.monthlyPrice ? parseMoneyToMinor(body.monthlyPrice, currency) : null,
      salePriceMinor: body.salePrice ? parseMoneyToMinor(body.salePrice, currency) : null,
      coverImage: body.coverImage || null,
      galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : [],
      status: (body.status || 'PUBLISHED') as StayListingStatus,
      translations: body.translations || {
        en: {
          title: String(body.title || ''),
          summary: body.summary || '',
          description: String(body.description || ''),
          seoTitle: body.seoTitle || '',
          seoDescription: body.seoDescription || '',
        },
      },
      units: Array.isArray(body.units)
        ? body.units.map((u: { name: string; maxGuests?: number; price?: string }) => ({
            name: String(u.name || 'Unit'),
            maxGuests: Number(u.maxGuests || 2),
            nightlyPriceMinor:
              purpose === 'SHORT_TERM_STAY' && u.price ? parseMoneyToMinor(u.price, currency) : null,
            monthlyPriceMinor:
              purpose === 'LONG_TERM_RENTAL' && u.price ? parseMoneyToMinor(u.price, currency) : null,
          }))
        : undefined,
    });

    return NextResponse.json({ stay }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create stay property';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '');
    const status = body?.status as StayListingStatus;
    if (!id || !status) return NextResponse.json({ error: 'id and status are required' }, { status: 400 });

    const updated = await prisma.stayProperty.update({
      where: { id },
      data: {
        status,
        publishedAt: status === 'PUBLISHED' ? new Date() : undefined,
        archivedAt: status === 'ARCHIVED' ? new Date() : null,
      },
    });

    return NextResponse.json({
      stay: {
        ...updated,
        nightlyPriceMinor: updated.nightlyPriceMinor?.toString() ?? null,
        monthlyPriceMinor: updated.monthlyPriceMinor?.toString() ?? null,
        salePriceMinor: updated.salePriceMinor?.toString() ?? null,
        depositAmountMinor: updated.depositAmountMinor?.toString() ?? null,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update stay status';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
