import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminRequest } from '@/utils/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const conversations = await prisma.bookingConversation.findMany({
    orderBy: { lastMessageAt: 'desc' },
    take: 60,
    include: {
      messages: { orderBy: { createdAt: 'asc' }, take: 80 },
      booking: { select: { bookingReference: true, customerName: true, status: true } },
    },
  });

  return NextResponse.json({ conversations });
}

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const conversationId = String(body?.conversationId || '');
    const action = String(body?.action || '');
    const messageText = String(body?.message || '').trim();

    if (!conversationId) {
      return NextResponse.json({ error: 'conversationId is required' }, { status: 400 });
    }

    if (action === 'accept') {
      await prisma.bookingConversation.update({
        where: { id: conversationId },
        data: { mode: 'HUMAN', status: 'OPEN', assignedAdminId: 'admin', lastMessageAt: new Date() },
      });
      await prisma.bookingMessage.create({
        data: {
          conversationId,
          sender: 'SYSTEM',
          body: 'A live TALAGO support agent joined the chat.',
        },
      });
    } else if (action === 'reply') {
      if (!messageText) {
        return NextResponse.json({ error: 'Message text is required' }, { status: 400 });
      }
      await prisma.bookingConversation.update({
        where: { id: conversationId },
        data: { mode: 'HUMAN', status: 'OPEN', assignedAdminId: 'admin', lastMessageAt: new Date() },
      });
      await prisma.bookingMessage.create({
        data: {
          conversationId,
          sender: 'ADMIN',
          body: messageText,
        },
      });
    } else if (action === 'return_to_ai') {
      await prisma.bookingConversation.update({
        where: { id: conversationId },
        data: { mode: 'AI', status: 'OPEN', assignedAdminId: null },
      });
      await prisma.bookingMessage.create({
        data: {
          conversationId,
          sender: 'SYSTEM',
          body: 'This conversation has been returned to the AI assistant.',
        },
      });
    } else if (action === 'close') {
      await prisma.bookingConversation.update({
        where: { id: conversationId },
        data: { mode: 'CLOSED', status: 'CLOSED' },
      });
    } else {
      return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
    }

    const updated = await prisma.bookingConversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: 'asc' }, take: 80 } },
    });

    return NextResponse.json({ conversation: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Inbox action failed' },
      { status: 500 }
    );
  }
}
