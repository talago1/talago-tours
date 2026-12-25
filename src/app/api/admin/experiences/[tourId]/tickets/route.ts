import { NextRequest, NextResponse } from 'next/server';
import { TicketPricingMode } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { isAdminRequest } from '@/utils/adminAuth';

export const dynamic = 'force-dynamic';

function serializeTicket(t: any) {
  return {
    ...t,
    priceMinor: t.priceMinor.toString(),
    originalPriceMinor: t.originalPriceMinor ? t.originalPriceMinor.toString() : null,
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: { tourId: string } }
) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const tickets = await prisma.experienceTicketType.findMany({
    where: { tourId: params.tourId },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return NextResponse.json({ tickets: tickets.map(serializeTicket) });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { tourId: string } }
) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const list = Array.isArray(body?.tickets) ? body.tickets : [];

    await prisma.$transaction(async (tx) => {
      await tx.experienceTicketType.deleteMany({ where: { tourId: params.tourId } });
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        const priceMinor = BigInt(Math.max(0, Math.round(Number(item.price || 0) * 100)));
        const origMinor =
          item.originalPrice !== undefined && item.originalPrice !== '' && Number(item.originalPrice) > 0
            ? BigInt(Math.round(Number(item.originalPrice) * 100))
            : null;

        await tx.experienceTicketType.create({
          data: {
            tourId: params.tourId,
            name: typeof item.name === 'object' && item.name ? item.name : { en: String(item.name || 'Standard') },
            description:
              item.description && typeof item.description === 'object'
                ? item.description
                : item.description
                  ? { en: String(item.description) }
                  : undefined,
            pricingMode: item.pricingMode === 'PER_GROUP' ? TicketPricingMode.PER_GROUP : TicketPricingMode.PER_PERSON,
            peoplePerTicket: Math.max(1, Number(item.peoplePerTicket || 1)),
            priceMinor,
            originalPriceMinor: origMinor,
            currency: String(item.currency || 'USD').toUpperCase(),
            minAge: item.minAge !== null && item.minAge !== '' && item.minAge !== undefined ? Number(item.minAge) : null,
            maxAge: item.maxAge !== null && item.maxAge !== '' && item.maxAge !== undefined ? Number(item.maxAge) : null,
            minQty: Math.max(1, Number(item.minQty || 1)),
            maxQty: item.maxQty !== null && item.maxQty !== '' && item.maxQty !== undefined ? Number(item.maxQty) : null,
            seatsConsumed: Math.max(1, Number(item.seatsConsumed || item.peoplePerTicket || 1)),
            isDefault: Boolean(item.isDefault || i === 0),
            isActive: item.isActive !== false,
            sortOrder: i,
          },
        });
      }
    });

    const updated = await prisma.experienceTicketType.findMany({
      where: { tourId: params.tourId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return NextResponse.json({ tickets: updated.map(serializeTicket) });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save ticket tiers' },
      { status: 400 }
    );
  }
}
