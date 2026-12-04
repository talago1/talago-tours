import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';
import { clientKey, rateLimit, tooManyRequests } from '@/utils/rateLimit';
import { sanitizePlain, sanitizeText } from '@/utils/sanitize';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tourId = searchParams.get('tourId');
    const threadId = searchParams.get('threadId');
    const session = await getSessionFromRequest(request);

    if (threadId) {
      const thread = await prisma.preBookingThread.findUnique({
        where: { id: threadId },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
      });
      if (!thread) return NextResponse.json({ thread: null });
      if (thread.customerProfileId && session?.id && thread.customerProfileId !== session.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      return NextResponse.json({ thread });
    }

    if (!tourId || !session?.id) {
      return NextResponse.json({ thread: null });
    }

    const thread = await prisma.preBookingThread.findFirst({
      where: { tourId, customerProfileId: session.id },
      orderBy: { lastMessageAt: 'desc' },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    return NextResponse.json({ thread });
  } catch (err) {
    console.error('[GET /api/public/inquiries/thread] Error:', err);
    return NextResponse.json({ thread: null }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const limit = rateLimit(clientKey(request, 'pre-booking-inquiry'), 10, 10 * 60 * 1000);
  if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);

  try {
    const body = await request.json().catch(() => ({}));
    const tourId = typeof body.tourId === 'string' ? body.tourId.trim() : '';
    const threadId = typeof body.threadId === 'string' ? body.threadId.trim() : '';
    const rawMsg = typeof body.message === 'string' ? body.message : '';
    const messageBody = sanitizeText(rawMsg, 1200);

    if (!tourId || messageBody.length < 3) {
      return NextResponse.json({ error: 'tourId and message (min 3 chars) are required.' }, { status: 400 });
    }

    const session = await getSessionFromRequest(request);
    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      select: { id: true, supplierId: true },
    });
    if (!tour) return NextResponse.json({ error: 'Listing not found' }, { status: 404 });

    const travelerName = sanitizePlain(
      typeof body.travelerName === 'string' && body.travelerName.trim()
        ? body.travelerName
        : session?.name || 'Traveler',
      60,
    );
    const travelerEmail =
      typeof body.travelerEmail === 'string' && body.travelerEmail.includes('@')
        ? body.travelerEmail.trim().slice(0, 120)
        : session?.email || null;

    let thread = threadId
      ? await prisma.preBookingThread.findUnique({ where: { id: threadId } })
      : session?.id
      ? await prisma.preBookingThread.findFirst({
          where: { tourId, customerProfileId: session.id },
          orderBy: { lastMessageAt: 'desc' },
        })
      : null;

    if (!thread) {
      thread = await prisma.preBookingThread.create({
        data: {
          tourId: tour.id,
          supplierId: tour.supplierId,
          customerProfileId: session?.id || null,
          travelerName: travelerName || 'Traveler',
          travelerEmail,
          lastMessageAt: new Date(),
        },
      });
    } else {
      await prisma.preBookingThread.update({
        where: { id: thread.id },
        data: { lastMessageAt: new Date() },
      });
    }

    await prisma.preBookingMessage.create({
      data: {
        threadId: thread.id,
        sender: 'TRAVELER',
        body: messageBody,
      },
    });

    const updated = await prisma.preBookingThread.findUnique({
      where: { id: thread.id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });

    return NextResponse.json({ thread: updated }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/public/inquiries/thread] Error:', err);
    return NextResponse.json({ error: 'Failed to send inquiry message' }, { status: 500 });
  }
}
