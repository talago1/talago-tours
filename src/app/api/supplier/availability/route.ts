import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const tourId = searchParams.get('tourId');
    const month = searchParams.get('month'); // YYYY-MM

    const tours = await prisma.tour.findMany({
      where: { supplierId: profile.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        slug: true,
        vertical: true,
        basePriceUSD: true,
        maxCapacity: true,
        translations: true,
      },
    });

    if (!tourId) {
      return NextResponse.json({ tours, rules: [] });
    }

    const ownsTour = tours.some((t) => t.id === tourId);
    if (!ownsTour) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    const where: Record<string, unknown> = { tourId };
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const start = new Date(`${month}-01T00:00:00.000Z`);
      const [y, m] = month.split('-').map(Number);
      const nextM = m === 12 ? 1 : m + 1;
      const nextY = m === 12 ? y + 1 : y;
      const end = new Date(`${nextY}-${String(nextM).padStart(2, '0')}-01T00:00:00.000Z`);
      where.date = { gte: start, lt: end };
    }

    const rules = await prisma.tourAvailability.findMany({
      where,
      orderBy: { date: 'asc' },
    });

    return NextResponse.json({ tours, rules });
  } catch (err) {
    console.error('[GET /api/supplier/availability] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const body = await request.json().catch(() => ({}));
    const { tourId, date, status, adultPriceOverride, capacityOverride } = body;

    if (!tourId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: 'Valid tourId and YYYY-MM-DD date are required' }, { status: 400 });
    }

    const tour = await prisma.tour.findFirst({
      where: { id: tourId, supplierId: profile.id },
      select: { id: true },
    });
    if (!tour) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    const resolvedStatus = ['AVAILABLE', 'BLOCKED', 'LIMITED'].includes(status) ? status : 'AVAILABLE';
    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    const rule = await prisma.tourAvailability.upsert({
      where: { tourId_date: { tourId, date: parsedDate } },
      create: {
        tourId,
        date: parsedDate,
        status: resolvedStatus,
        adultPriceOverride: adultPriceOverride != null && adultPriceOverride !== '' ? Number(adultPriceOverride) : null,
        capacityOverride: capacityOverride != null && capacityOverride !== '' ? Number(capacityOverride) : null,
      },
      update: {
        status: resolvedStatus,
        adultPriceOverride: adultPriceOverride != null && adultPriceOverride !== '' ? Number(adultPriceOverride) : null,
        capacityOverride: capacityOverride != null && capacityOverride !== '' ? Number(capacityOverride) : null,
      },
    });

    revalidateTag('tours');
    return NextResponse.json({ rule });
  } catch (err) {
    console.error('[POST /api/supplier/availability] Error:', err);
    return NextResponse.json({ error: 'Failed to update availability' }, { status: 500 });
  }
}
