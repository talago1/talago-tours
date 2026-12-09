import { prisma } from '@/lib/prisma';
import { dispatchStatusChangeNotifications } from '@/utils/notificationDispatcher';

/**
 * Auto-declines pending Request-to-Book reservations whose supplier response
 * window (requestExpiresAt) has elapsed, releasing capacity and notifying travelers.
 */
export async function expireTimedOutBookingRequests(now = new Date()): Promise<number> {
  const expired = await prisma.booking.findMany({
    where: {
      status: 'PENDING',
      confirmationMode: 'REQUEST',
      requestExpiresAt: { lte: now },
    },
    select: { id: true },
  });

  if (expired.length === 0) return 0;

  const ids = expired.map((b) => b.id);
  const result = await prisma.booking.updateMany({
    where: {
      id: { in: ids },
      status: 'PENDING',
    },
    data: {
      status: 'CANCELLED',
      notes: 'Auto-declined: supplier response window expired',
    },
  });

  if (result.count > 0) {
    await Promise.allSettled(
      ids.map((id) => dispatchStatusChangeNotifications(id, 'PENDING', 'CANCELLED'))
    );
  }

  return result.count;
}
