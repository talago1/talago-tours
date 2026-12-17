import { NextRequest, NextResponse } from 'next/server';
import { StayListingStatus, StayPropertyType, StayPurpose } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { isAdminRequest } from '@/utils/adminAuth';
import { parseMoneyToMinor } from '@/core/money/money';
import { createStayProperty, updateStayProperty } from '@/domains/stays/stayService';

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
      areaSqm: body.areaSqm ? Number(body.areaSqm) : null,
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
      safetyFeatures: Array.isArray(body.safetyFeatures) ? body.safetyFeatures : [],
      houseRules: Array.isArray(body.houseRules) ? body.houseRules : [],
      checkInTime: body.checkInTime || '15:00',
      checkOutTime: body.checkOutTime || '11:00',
      minNights: body.minNights ? Number(body.minNights) : 1,
      maxNights: body.maxNights ? Number(body.maxNights) : null,
      instantConfirm: Boolean(body.instantConfirm),
      purposeSpecs: body.purposeSpecs || null,
      cancellationPolicyText: body.cancellationPolicyText || null,
      currency,
      nightlyPriceMinor: body.nightlyPrice ? parseMoneyToMinor(body.nightlyPrice, currency) : null,
      monthlyPriceMinor: body.monthlyPrice ? parseMoneyToMinor(body.monthlyPrice, currency) : null,
      salePriceMinor: body.salePrice ? parseMoneyToMinor(body.salePrice, currency) : null,
      cleaningFeeMinor: body.cleaningFee ? parseMoneyToMinor(body.cleaningFee, currency) : BigInt(0),
      securityDepositMinor: body.securityDeposit ? parseMoneyToMinor(body.securityDeposit, currency) : BigInt(0),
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
        ? body.units.map((u: any) => ({
            name: String(u.name || 'Unit'),
            roomCategory: u.roomCategory || null,
            roomSizeSqm: u.roomSizeSqm ? Number(u.roomSizeSqm) : null,
            bedConfig: u.bedConfig || null,
            quantity: u.quantity ? Number(u.quantity) : 1,
            maxGuests: Number(u.maxGuests || 2),
            maxAdults: u.maxAdults ? Number(u.maxAdults) : Number(u.maxGuests || 2),
            maxChildren: u.maxChildren ? Number(u.maxChildren) : 0,
            mealPlan: u.mealPlan || null,
            amenities: Array.isArray(u.amenities) ? u.amenities : [],
            photos: Array.isArray(u.photos) ? u.photos : [],
            nightlyPriceMinor:
              purpose === 'SHORT_TERM_STAY' && (u.price || u.nightlyPrice)
                ? parseMoneyToMinor(u.price || u.nightlyPrice, currency)
                : null,
            monthlyPriceMinor:
              purpose === 'LONG_TERM_RENTAL' && (u.price || u.monthlyPrice)
                ? parseMoneyToMinor(u.price || u.monthlyPrice, currency)
                : null,
          }))
        : undefined,
    });

    return NextResponse.json({ stay }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create stay property';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    const currency = (body?.currency || 'USD').toUpperCase();
    const purpose = (body?.purpose || 'SHORT_TERM_STAY') as StayPurpose;

    const stay = await updateStayProperty(id, {
      purpose,
      propertyType: body.propertyType as StayPropertyType,
      destinationId: body.destinationId || null,
      countryCode: body.countryCode || 'EG',
      city: body.city || null,
      address: body.address || null,
      addressVisibility: body.addressVisibility || 'CITY_ONLY',
      bedrooms: body.bedrooms !== undefined ? Number(body.bedrooms) : undefined,
      bathrooms: body.bathrooms !== undefined ? Number(body.bathrooms) : undefined,
      beds: body.beds !== undefined ? Number(body.beds) : undefined,
      maxGuests: body.maxGuests !== undefined ? Number(body.maxGuests) : undefined,
      areaSqm: body.areaSqm ? Number(body.areaSqm) : null,
      amenities: Array.isArray(body.amenities) ? body.amenities : undefined,
      safetyFeatures: Array.isArray(body.safetyFeatures) ? body.safetyFeatures : undefined,
      houseRules: Array.isArray(body.houseRules) ? body.houseRules : undefined,
      checkInTime: body.checkInTime || undefined,
      checkOutTime: body.checkOutTime || undefined,
      minNights: body.minNights ? Number(body.minNights) : undefined,
      maxNights: body.maxNights ? Number(body.maxNights) : null,
      instantConfirm: body.instantConfirm !== undefined ? Boolean(body.instantConfirm) : undefined,
      purposeSpecs: body.purposeSpecs || undefined,
      cancellationPolicyText: body.cancellationPolicyText ?? undefined,
      currency,
      nightlyPriceMinor: body.nightlyPrice ? parseMoneyToMinor(body.nightlyPrice, currency) : null,
      monthlyPriceMinor: body.monthlyPrice ? parseMoneyToMinor(body.monthlyPrice, currency) : null,
      salePriceMinor: body.salePrice ? parseMoneyToMinor(body.salePrice, currency) : null,
      cleaningFeeMinor: body.cleaningFee ? parseMoneyToMinor(body.cleaningFee, currency) : BigInt(0),
      securityDepositMinor: body.securityDeposit ? parseMoneyToMinor(body.securityDeposit, currency) : BigInt(0),
      coverImage: body.coverImage ?? undefined,
      galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : undefined,
      status: body.status as StayListingStatus,
      translations: body.translations,
      units: Array.isArray(body.units)
        ? body.units.map((u: any) => ({
            name: String(u.name || 'Unit'),
            roomCategory: u.roomCategory || null,
            roomSizeSqm: u.roomSizeSqm ? Number(u.roomSizeSqm) : null,
            bedConfig: u.bedConfig || null,
            quantity: u.quantity ? Number(u.quantity) : 1,
            maxGuests: Number(u.maxGuests || 2),
            maxAdults: u.maxAdults ? Number(u.maxAdults) : Number(u.maxGuests || 2),
            maxChildren: u.maxChildren ? Number(u.maxChildren) : 0,
            mealPlan: u.mealPlan || null,
            amenities: Array.isArray(u.amenities) ? u.amenities : [],
            photos: Array.isArray(u.photos) ? u.photos : [],
            nightlyPriceMinor:
              purpose === 'SHORT_TERM_STAY' && (u.price || u.nightlyPrice)
                ? parseMoneyToMinor(u.price || u.nightlyPrice, currency)
                : null,
            monthlyPriceMinor:
              purpose === 'LONG_TERM_RENTAL' && (u.price || u.monthlyPrice)
                ? parseMoneyToMinor(u.price || u.monthlyPrice, currency)
                : null,
          }))
        : undefined,
    });

    return NextResponse.json({ stay });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update stay property';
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
    const reviewDecision = typeof body?.reviewDecision === 'string' ? body.reviewDecision : undefined;
    const reviewNote = typeof body?.reviewNote === 'string' ? body.reviewNote.trim() : undefined;
    if (!id || !status) return NextResponse.json({ error: 'id and status are required' }, { status: 400 });

    const existing = await prisma.stayProperty.findUnique({
      where: { id },
      select: { purposeSpecs: true },
    });
    const prevSpecs = (existing?.purposeSpecs && typeof existing.purposeSpecs === 'object' ? existing.purposeSpecs : {}) as Record<string, unknown>;
    const nextSpecs =
      reviewDecision || reviewNote !== undefined
        ? {
            ...prevSpecs,
            ...(reviewDecision ? { reviewDecision } : {}),
            ...(reviewNote !== undefined ? { reviewNote } : {}),
            reviewedAt: new Date().toISOString(),
          }
        : undefined;

    const updated = await prisma.stayProperty.update({
      where: { id },
      data: {
        status,
        publishedAt: status === 'PUBLISHED' ? new Date() : undefined,
        archivedAt: status === 'ARCHIVED' ? new Date() : null,
        ...(nextSpecs ? { purposeSpecs: nextSpecs as any } : {}),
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
