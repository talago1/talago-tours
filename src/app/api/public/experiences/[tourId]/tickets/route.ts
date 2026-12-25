import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: { tourId: string } }
) {
  try {
    const tickets = await prisma.experienceTicketType.findMany({
      where: {
        tourId: params.tourId,
        isActive: true,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return NextResponse.json({
      tickets: tickets.map((t) => ({
        id: t.id,
        tourId: t.tourId,
        name: t.name,
        description: t.description,
        pricingMode: t.pricingMode,
        peoplePerTicket: t.peoplePerTicket,
        priceMinor: t.priceMinor.toString(),
        originalPriceMinor: t.originalPriceMinor ? t.originalPriceMinor.toString() : null,
        currency: t.currency,
        minAge: t.minAge,
        maxAge: t.maxAge,
        minQty: t.minQty,
        maxQty: t.maxQty,
        seatsConsumed: t.seatsConsumed,
        isDefault: t.isDefault,
        isActive: t.isActive,
        sortOrder: t.sortOrder,
      })),
    });
  } catch (error) {
    console.error('[public tickets GET] failed:', error);
    return NextResponse.json({ error: 'Failed to load ticket tiers' }, { status: 500 });
  }
}
