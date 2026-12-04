import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';
import { sanitizeText } from '@/utils/sanitize';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) return NextResponse.json({ threads: [] });

    const threads = await prisma.preBookingThread.findMany({
      where: { supplierId: profile.id },
      orderBy: { lastMessageAt: 'desc' },
      take: 50,
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    return NextResponse.json({ threads });
  } catch (err) {
    console.error('[GET /api/supplier/inquiries] Error:', err);
    return NextResponse.json({ threads: [] }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const body = await request.json().catch(() => ({}));
    const threadId = typeof body.threadId === 'string' ? body.threadId.trim() : '';
    const messageBody = sanitizeText(typeof body.message === 'string' ? body.message : '', 1200);

    if (!threadId || messageBody.length < 2) {
      return NextResponse.json({ error: 'threadId and message are required' }, { status: 400 });
    }

    const thread = await prisma.preBookingThread.findFirst({
      where: { id: threadId, supplierId: profile.id },
    });
    if (!thread) return NextResponse.json({ error: 'Thread not found' }, { status: 404 });

    await prisma.$transaction([
      prisma.preBookingMessage.create({
        data: {
          threadId: thread.id,
          sender: 'HOST',
          body: messageBody,
        },
      }),
      prisma.preBookingThread.update({
        where: { id: thread.id },
        data: { lastMessageAt: new Date() },
      }),
    ]);

    const updated = await prisma.preBookingThread.findUnique({
      where: { id: thread.id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });

    return NextResponse.json({ thread: updated });
  } catch (err) {
    console.error('[POST /api/supplier/inquiries] Error:', err);
    return NextResponse.json({ error: 'Failed to reply' }, { status: 500 });
  }
}
