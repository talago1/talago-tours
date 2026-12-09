import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const tours = await prisma.tour.findMany({
      select: {
        id: true,
        slug: true,
        translations: true,
        adultPriceMinor: true,
        childPriceMinor: true,
        childMinAge: true,
        childMaxAge: true,
        infantPriceMinor: true,
        infantMinAge: true,
        infantMaxAge: true,
        ageRestrictionsNotes: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      tours: tours.map((t) => ({
        ...t,
        adultPrice: t.adultPriceMinor / 100,
        childPrice: t.childPriceMinor != null ? t.childPriceMinor / 100 : null,
        infantPrice: t.infantPriceMinor != null ? t.infantPriceMinor / 100 : null,
      })),
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch tours' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { tourId, pricing } = body;

    if (!tourId || !pricing) {
      return NextResponse.json(
        { error: 'tourId and pricing are required' },
        { status: 400 },
      );
    }

    const data: Record<string, unknown> = {};

    if (pricing.childPrice !== undefined) data.childPriceMinor = pricing.childPrice != null ? Math.round(Number(pricing.childPrice) * 100) : null;
    if (pricing.childMinAge !== undefined) data.childMinAge = pricing.childMinAge;
    if (pricing.childMaxAge !== undefined) data.childMaxAge = pricing.childMaxAge;
    if (pricing.infantPrice !== undefined) data.infantPriceMinor = pricing.infantPrice != null ? Math.round(Number(pricing.infantPrice) * 100) : null;
    if (pricing.infantMinAge !== undefined) data.infantMinAge = pricing.infantMinAge;
    if (pricing.infantMaxAge !== undefined) data.infantMaxAge = pricing.infantMaxAge;
    if (pricing.ageRestrictionsNotes !== undefined) data.ageRestrictionsNotes = pricing.ageRestrictionsNotes;

    const tour = await prisma.tour.update({
      where: { id: tourId },
      data,
      select: {
        id: true,
        slug: true,
        translations: true,
        adultPriceMinor: true,
        childPriceMinor: true,
        childMinAge: true,
        childMaxAge: true,
        infantPriceMinor: true,
        infantMinAge: true,
        infantMaxAge: true,
        ageRestrictionsNotes: true,
      },
    });

    return NextResponse.json({
      tour: {
        ...tour,
        adultPrice: tour.adultPriceMinor / 100,
        childPrice: tour.childPriceMinor != null ? tour.childPriceMinor / 100 : null,
        infantPrice: tour.infantPriceMinor != null ? tour.infantPriceMinor / 100 : null,
      },
      message: 'Pricing updated',
    });
  } catch {
    return NextResponse.json({ error: 'Failed to update pricing' }, { status: 500 });
  }
}
