import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { formatIcalDateUTC } from '@/lib/ical';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: { tourId: string } },
) {
  try {
    const key = params.tourId;
    const tour = await prisma.tour.findFirst({
      where: { OR: [{ id: key }, { slug: key }] },
      select: {
        id: true,
        slug: true,
        vertical: true,
        type: true,
        status: true,
        maxCapacity: true,
      },
    });

    if (!tour || tour.status === 'ARCHIVED') {
      return new NextResponse('Listing not found', { status: 404 });
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const [manualBlocks, activeBookings] = await Promise.all([
      prisma.tourAvailability.findMany({
        where: {
          tourId: tour.id,
          source: 'MANUAL',
          date: { gte: today },
          status: { not: 'AVAILABLE' },
        },
        select: { id: true, date: true },
      }),
      prisma.booking.findMany({
        where: {
          tourId: tour.id,
          status: { in: ['PENDING', 'CONFIRMED'] },
          travelDate: { gte: today },
        },
        select: {
          id: true,
          travelDate: true,
          guestCount: true,
          bookingAnswers: true,
        },
      }),
    ]);

    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TALAGO//Availability Feed 1.0//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
    ];

    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';

    for (const block of manualBlocks) {
      const start = new Date(block.date);
      const end = new Date(start.getTime() + 86_400_000);
      lines.push(
        'BEGIN:VEVENT',
        `UID:avail-${block.id}@talago-tours.com`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${formatIcalDateUTC(start)}`,
        `DTEND;VALUE=DATE:${formatIcalDateUTC(end)}`,
        'SUMMARY:Unavailable - TALAGO',
        'END:VEVENT',
      );
    }

    // Aggregate per-day guest count for shared experiences
    const dayGuests = new Map<string, number>();
    for (const b of activeBookings) {
      const dateKey = new Date(b.travelDate).toISOString().slice(0, 10);
      dayGuests.set(dateKey, (dayGuests.get(dateKey) ?? 0) + (b.guestCount || 1));
    }

    const emittedBookingDates = new Set<string>();
    for (const b of activeBookings) {
      const start = new Date(b.travelDate);
      const dateKey = start.toISOString().slice(0, 10);
      const answers = (b.bookingAnswers as Record<string, unknown> | null) || {};
      const shouldBlock =
        tour.vertical === 'STAY' ||
        tour.type === 'PRIVATE' ||
        (dayGuests.get(dateKey) ?? 0) >= Math.max(1, tour.maxCapacity || 1);

      if (!shouldBlock) continue;

      let end = new Date(start.getTime() + 86_400_000);
      if (tour.vertical === 'STAY' && typeof answers._checkOutDate === 'string') {
        const parsedOut = new Date(`${answers._checkOutDate}T00:00:00.000Z`);
        if (!isNaN(parsedOut.getTime()) && parsedOut > start) {
          end = parsedOut;
        }
      }

      if (tour.vertical !== 'STAY') {
        if (emittedBookingDates.has(dateKey)) continue;
        emittedBookingDates.add(dateKey);
      }

      lines.push(
        'BEGIN:VEVENT',
        `UID:booking-${b.id}@talago-tours.com`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${formatIcalDateUTC(start)}`,
        `DTEND;VALUE=DATE:${formatIcalDateUTC(end)}`,
        'SUMMARY:Reserved - TALAGO',
        'END:VEVENT',
      );
    }

    lines.push('END:VCALENDAR', '');

    return new NextResponse(lines.join('\r\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `inline; filename="talago-${tour.slug}.ics"`,
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch (err) {
    console.error('[GET /api/public/tours/[tourId]/ical] Error:', err);
    return new NextResponse('Internal server error', { status: 500 });
  }
}
