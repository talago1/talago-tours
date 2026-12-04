import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clientKey, rateLimit, tooManyRequests } from '@/utils/rateLimit';
import { sanitizePlain, sanitizeText } from '@/utils/sanitize';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tourId = searchParams.get('tourId');
    if (!tourId) {
      return NextResponse.json({ questions: [] });
    }

    const questions = await prisma.listingQuestion.findMany({
      where: { tourId, isPublic: true },
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: {
        id: true,
        customerName: true,
        question: true,
        answer: true,
        answeredBy: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ questions });
  } catch (err) {
    console.error('[GET /api/public/questions] Error:', err);
    return NextResponse.json({ questions: [] });
  }
}

export async function POST(request: NextRequest) {
  const limit = rateLimit(clientKey(request, 'listing-question'), 5, 10 * 60 * 1000);
  if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);

  try {
    const body = await request.json().catch(() => ({}));
    const tourId = sanitizePlain(body.tourId, 60);
    const customerName = sanitizePlain(body.customerName, 80) || 'Traveler';
    const question = sanitizeText(body.question, 600);

    if (!tourId || !question || question.length < 8) {
      return NextResponse.json({ error: 'Please enter a valid question (at least 8 characters).' }, { status: 400 });
    }

    const created = await prisma.listingQuestion.create({
      data: {
        tourId,
        customerName,
        question,
        isPublic: false,
      },
      select: { id: true, question: true },
    });

    return NextResponse.json({ success: true, question: created }, { status: 201 });
  } catch (err) {
    console.error('[POST /api/public/questions] Error:', err);
    return NextResponse.json({ error: 'Failed to submit question' }, { status: 500 });
  }
}
