import { prisma } from '@/lib/prisma';

export async function createOrGetThread(params: {
  customerId?: string | null;
  supplierId?: string | null;
  domain?: 'EXPERIENCE' | 'STAY' | null;
  bookingId?: string | null;
  subject: string;
}) {
  if (params.bookingId) {
    const existing = await prisma.platformThread.findFirst({
      where: { bookingId: params.bookingId, domain: params.domain ?? undefined },
    });
    if (existing) return existing;
  }

  return prisma.platformThread.create({
    data: {
      customerId: params.customerId ?? null,
      supplierId: params.supplierId ?? null,
      domain: params.domain ?? null,
      bookingId: params.bookingId ?? null,
      subject: params.subject.trim(),
      status: 'OPEN',
    },
  });
}

export async function postThreadMessage(params: {
  threadId: string;
  senderType: 'CUSTOMER' | 'SUPPLIER' | 'ADMIN';
  senderId?: string | null;
  body: string;
}) {
  const cleanBody = params.body.trim();
  if (!cleanBody) {
    throw new Error('Message body is required');
  }

  const [message] = await prisma.$transaction([
    prisma.platformMessage.create({
      data: {
        threadId: params.threadId,
        senderType: params.senderType,
        senderId: params.senderId ?? null,
        body: cleanBody,
      },
    }),
    prisma.platformThread.update({
      where: { id: params.threadId },
      data: { lastMessageAt: new Date() },
    }),
  ]);

  return message;
}
