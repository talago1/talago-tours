import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { checkStayUnitAvailability } from '@/domains/stays/availability';
import { calculateStayPrice } from '@/domains/stays/pricing';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: { slug: string } },
) {
  if (!(await isFeatureEnabled('domain.stays'))) {
    return NextResponse.json({ error: 'Stays domain is currently disabled' }, { status: 404 });
  }

  const sp = request.nextUrl.searchParams;
  const unitId = sp.get('unitId')?.trim();
  const checkIn = sp.get('checkIn')?.trim();
  const checkOut = sp.get('checkOut')?.trim();
  const guests = Math.max(1, Number(sp.get('guests') || '1'));
  const unitsCount = Math.max(1, Number(sp.get('units') || '1'));

  if (!unitId || !checkIn || !checkOut) {
    return NextResponse.json(
      { error: 'unitId, checkIn, and checkOut are required' },
      { status: 400 },
    );
  }

  const stay = await prisma.stayProperty.findFirst({
    where: {
      slug: context.params.slug.trim().toLowerCase(),
      approvalStatus: 'PUBLISHED',
      archivedAt: null,
    },
  });

  if (!stay) {
    return NextResponse.json({ error: 'Property not found' }, { status: 404 });
  }

  if (stay.purpose === 'PROPERTY_FOR_SALE') {
    return NextResponse.json(
      { available: false, reason: 'SALE_LISTING_NOT_BOOKABLE' },
      { status: 400 },
    );
  }

  const avail = await checkStayUnitAvailability({
    stayId: stay.id,
    unitId,
    checkInDate: checkIn,
    checkOutDate: checkOut,
    guestsCount: guests,
    unitsCount,
  });

  if (!avail.available) {
    return NextResponse.json({
      available: false,
      reason: avail.reason ?? 'UNAVAILABLE',
      nights: avail.nights,
      remainingUnits: avail.remainingUnits,
    });
  }

  const unit = await prisma.stayUnit.findUniqueOrThrow({ where: { id: unitId } });
  const pricing = calculateStayPrice({
    purpose: stay.purpose,
    currency: stay.currency,
    nights: avail.nights,
    unitsCount,
    unitNightlyPriceMinor: unit.nightlyPriceMinor,
    stayNightlyPriceMinor: stay.nightlyPriceMinor,
    unitMonthlyPriceMinor: unit.monthlyPriceMinor,
    stayMonthlyPriceMinor: stay.monthlyPriceMinor,
    dateOverridePriceMinors: avail.dateOverridePriceMinors,
    nightDateKeys: avail.nightDateKeys,
  });

  return NextResponse.json({
    available: true,
    nights: avail.nights,
    remainingUnits: avail.remainingUnits,
    pricing: {
      currency: pricing.currency,
      nights: pricing.nights,
      unitsCount: pricing.unitsCount,
      totalAmountMinor: pricing.totalAmountMinor.toString(),
    },
  });
}
