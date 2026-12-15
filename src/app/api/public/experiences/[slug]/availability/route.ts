import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { checkExperienceAvailability } from '@/domains/experiences/availability';
import { calculateExperiencePrice, ExperienceExtraOption } from '@/domains/experiences/pricing';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: { slug: string } },
) {
  if (!(await isFeatureEnabled('domain.experiences'))) {
    return NextResponse.json({ error: 'Experiences are currently disabled' }, { status: 404 });
  }

  const sp = request.nextUrl.searchParams;
  const travelDate = sp.get('date');
  const timeSlot = sp.get('timeSlot') || '09:00';
  const adults = Math.max(1, Number(sp.get('adults') || '1'));
  const children = Math.max(0, Number(sp.get('children') || '0'));
  const infants = Math.max(0, Number(sp.get('infants') || '0'));
  const selectedExtraIds = (sp.get('extras') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (!travelDate || !/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
    return NextResponse.json({ error: 'Valid date (YYYY-MM-DD) is required' }, { status: 400 });
  }

  const exp = await prisma.experience.findFirst({
    where: {
      slug: context.params.slug.trim().toLowerCase(),
      approvalStatus: 'PUBLISHED',
      archivedAt: null,
    },
  });

  if (!exp) {
    return NextResponse.json({ error: 'Experience not found' }, { status: 404 });
  }

  const availability = await checkExperienceAvailability({
    experienceId: exp.id,
    travelDate,
    timeSlot,
    requestedGuests: adults + children + infants,
  });

  const extrasCatalog = Array.isArray(exp.extrasJson)
    ? (exp.extrasJson as unknown as ExperienceExtraOption[])
    : [];

  const pricing = calculateExperiencePrice({
    pricingModel: exp.pricingModel,
    currency: exp.currency,
    basePriceMinor: exp.basePriceMinor,
    childPriceMinor: exp.childPriceMinor,
    infantPriceMinor: exp.infantPriceMinor,
    privatePriceMinor: exp.privatePriceMinor,
    slotPriceOverrideMinor: availability.slotPriceOverrideMinor,
    datePriceOverrideMinor: availability.datePriceOverrideMinor,
    adultsCount: adults,
    childrenCount: children,
    infantsCount: infants,
    extrasCatalog,
    selectedExtraIds,
  });

  return NextResponse.json({
    available: availability.available,
    reason: availability.reason ?? null,
    mode: availability.mode,
    remainingCapacity: availability.remainingCapacity,
    pricing: {
      currency: pricing.currency,
      totalGuests: pricing.totalGuests,
      baseSubtotalMinor: pricing.baseSubtotalMinor.toString(),
      extrasSubtotalMinor: pricing.extrasSubtotalMinor.toString(),
      totalAmountMinor: pricing.totalAmountMinor.toString(),
      selectedExtras: pricing.selectedExtras,
    },
  });
}
