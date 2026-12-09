import { prisma } from '@/lib/prisma';

/**
 * Auto-declines pending Request-to-Book reservations whose supplier response
 * window (requestExpiresAt) has elapsed.
 */
export async function expireTimedOutBookingRequests(now = new Date()): Promise<number> {
  const result = await prisma.booking.updateMany({
    where: {
      status: 'PENDING',
      confirmationMode: 'REQUEST',
      requestExpiresAt: { lte: now },
    },
    data: {
      status: 'CANCELLED',
      notes: 'Auto-declined: supplier response window expired',
    },
  });
  return result.count;
}
