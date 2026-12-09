import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';
import { parseIcalBlockedDates, validateExternalIcalUrl } from '@/lib/ical';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const body = await request.json().catch(() => ({}));
    const { tourId, externalIcalUrl } = body as { tourId?: string; externalIcalUrl?: string | null };

    if (!tourId) {
      return NextResponse.json({ error: 'tourId is required' }, { status: 400 });
    }

    const tour = await prisma.tour.findFirst({
      where: { id: tourId, supplierId: profile.id },
      select: { id: true, slug: true },
    });
    if (!tour) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    const trimmedUrl = typeof externalIcalUrl === 'string' ? externalIcalUrl.trim() : '';
    const todayUTC = new Date();
    todayUTC.setUTCHours(0, 0, 0, 0);

    // Clear iCal feed if empty
    if (!trimmedUrl) {
      await prisma.$transaction([
        prisma.tourAvailability.deleteMany({
          where: { tourId: tour.id, source: 'ICAL', date: { gte: todayUTC } },
        }),
        prisma.tour.update({
          where: { id: tour.id },
          data: { externalIcalUrl: null, icalLastSyncedAt: null },
        }),
      ]);
      revalidateTag('tours');
      return NextResponse.json({ syncedCount: 0, externalIcalUrl: null, icalLastSyncedAt: null });
    }

    const validation = validateExternalIcalUrl(trimmedUrl);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    let icsText = '';
    try {
      const fetchRes = await fetch(validation.url, {
        signal: controller.signal,
        headers: { Accept: 'text/calendar, text/plain;q=0.9, */*;q=0.8' },
      });
      if (!fetchRes.ok) {
        return NextResponse.json({ error: `Remote calendar returned HTTP ${fetchRes.status}` }, { status: 422 });
      }
      icsText = await fetchRes.text();
      if (icsText.length > 2 * 1024 * 1024) {
        return NextResponse.json({ error: 'iCal feed exceeds 2MB limit' }, { status: 422 });
      }
    } finally {
      clearTimeout(timer);
    }

    const windowEndUTC = new Date(todayUTC.getTime() + 365 * 86_400_000);
    const blocked = parseIcalBlockedDates(icsText, todayUTC, windowEndUTC);
    const blockedDateObjs = blocked.map((b) => new Date(`${b.dateStr}T00:00:00.000Z`));

    await prisma.$transaction(async (tx) => {
      const existingRows = await tx.tourAvailability.findMany({
        where: { tourId: tour.id, date: { gte: todayUTC } },
        select: {
          date: true,
          source: true,
          priceOverrideMinor: true,
          childPriceOverrideMinor: true,
          capacityOverride: true,
        },
      });

      const manualProtectedDates = new Set<string>();
      for (const r of existingRows) {
        if (
          r.source === 'MANUAL' ||
          r.priceOverrideMinor != null ||
          r.childPriceOverrideMinor != null ||
          r.capacityOverride != null
        ) {
          manualProtectedDates.add(new Date(r.date).toISOString().slice(0, 10));
        }
      }

      // Delete stale ICAL rows not present in current feed (never touches MANUAL rows)
      await tx.tourAvailability.deleteMany({
        where: {
          tourId: tour.id,
          source: 'ICAL',
          date: {
            gte: todayUTC,
            notIn: blockedDateObjs,
          },
        },
      });

      for (const b of blocked) {
        if (manualProtectedDates.has(b.dateStr)) continue;
        const dt = new Date(`${b.dateStr}T00:00:00.000Z`);
        await tx.tourAvailability.upsert({
          where: { tourId_date: { tourId: tour.id, date: dt } },
          create: {
            tourId: tour.id,
            date: dt,
            status: 'BLACKOUT',
            source: 'ICAL',
            externalEventUid: b.uid.slice(0, 180),
            notes: 'Synced via external iCal',
          },
          update: {
            status: 'BLACKOUT',
            source: 'ICAL',
            externalEventUid: b.uid.slice(0, 180),
            notes: 'Synced via external iCal',
          },
        });
      }

      await tx.tour.update({
        where: { id: tour.id },
        data: {
          externalIcalUrl: validation.url,
          icalLastSyncedAt: new Date(),
        },
      });
    });

    revalidateTag('tours');
    revalidateTag(`tour-${tour.slug}`);

    return NextResponse.json({
      syncedCount: blocked.length,
      externalIcalUrl: validation.url,
      icalLastSyncedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[POST /api/supplier/calendar/sync-ical] Error:', err);
    return NextResponse.json({ error: 'Failed to sync external iCal feed' }, { status: 500 });
  }
}
