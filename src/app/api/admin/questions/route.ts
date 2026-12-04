import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const questions = await prisma.listingQuestion.findMany({
      orderBy: [{ isPublic: 'asc' }, { createdAt: 'desc' }],
      take: 100,
    });
    return NextResponse.json({ questions });
  } catch (err) {
    console.error('[GET /api/admin/questions] Error:', err);
    return NextResponse.json({ questions: [] }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { id, answer, isPublic } = body;
    if (!id) return NextResponse.json({ error: 'Missing question id' }, { status: 400 });

    const updated = await prisma.listingQuestion.update({
      where: { id },
      data: {
        ...(answer !== undefined && { answer: String(answer).trim(), answeredBy: 'Talago Concierge' }),
        ...(typeof isPublic === 'boolean' && { isPublic }),
      },
    });
    return NextResponse.json({ question: updated });
  } catch (err) {
    console.error('[PATCH /api/admin/questions] Error:', err);
    return NextResponse.json({ error: 'Failed to update question' }, { status: 500 });
  }
}
