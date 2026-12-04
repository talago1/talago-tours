import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const reviewId = String(body.reviewId || '').trim();
    if (!reviewId) return NextResponse.json({ error: 'Missing reviewId' }, { status: 400 });

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: { helpfulCount: { increment: 1 } },
      select: { id: true, helpfulCount: true },
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Failed to update vote' }, { status: 500 });
  }
}
