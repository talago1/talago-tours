import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/core/auth/rbac';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { createOrGetThread, postThreadMessage } from '@/core/comms/messagingService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await isFeatureEnabled('channel.in_app'))) {
    return NextResponse.json({ error: 'In-app messaging is disabled' }, { status: 403 });
  }

  const auth = await requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const isAdmin = auth.roles.includes('ADMIN') || auth.roles.includes('STAFF');
  const supplier = auth.userId
    ? await prisma.supplierProfile.findUnique({
        where: { userId: auth.userId },
        select: { id: true },
      })
    : null;

  const threads = await prisma.platformThread.findMany({
    where: isAdmin
      ? undefined
      : {
          OR: [
            ...(auth.userId ? [{ customerId: auth.userId }] : []),
            ...(supplier ? [{ supplierId: supplier.id }] : []),
          ],
        },
    orderBy: { lastMessageAt: 'desc' },
    take: 50,
    include: {
      messages: {
        orderBy: { createdAt: 'asc' },
        take: 50,
      },
    },
  });

  return NextResponse.json({ threads });
}

export async function POST(request: NextRequest) {
  if (!(await isFeatureEnabled('channel.in_app'))) {
    return NextResponse.json({ error: 'In-app messaging is disabled' }, { status: 403 });
  }

  const auth = await requireAuth(request);
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const isAdmin = auth.roles.includes('ADMIN') || auth.roles.includes('STAFF');

    if (body?.threadId) {
      const thread = await prisma.platformThread.findUnique({
        where: { id: String(body.threadId) },
      });
      if (!thread) {
        return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
      }

      const supplier = auth.userId
        ? await prisma.supplierProfile.findUnique({
            where: { userId: auth.userId },
            select: { id: true },
          })
        : null;

      const ownsThread =
        isAdmin ||
        (auth.userId && thread.customerId === auth.userId) ||
        (supplier && thread.supplierId === supplier.id);

      if (!ownsThread) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      const senderType = isAdmin ? 'ADMIN' : supplier && thread.supplierId === supplier.id ? 'SUPPLIER' : 'CUSTOMER';
      const message = await postThreadMessage({
        threadId: thread.id,
        senderType,
        senderId: auth.userId,
        body: String(body.body || ''),
      });
      return NextResponse.json({ message }, { status: 201 });
    }

    const thread = await createOrGetThread({
      customerId: auth.userId,
      supplierId: body.supplierId ?? null,
      domain: body.domain ?? null,
      bookingId: body.bookingId ?? null,
      subject: String(body.subject || 'Support Request'),
    });

    const message = await postThreadMessage({
      threadId: thread.id,
      senderType: isAdmin ? 'ADMIN' : 'CUSTOMER',
      senderId: auth.userId,
      body: String(body.body || ''),
    });

    return NextResponse.json({ thread, message }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Messaging failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
