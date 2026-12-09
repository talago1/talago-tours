import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { dispatchStatusChangeNotifications } from '@/utils/notificationDispatcher';
import { getPaymentGatewayProvider } from '@/lib/payments/paymob';
import { writeAuditLog } from '@/lib/auditLog';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json().catch(() => null);
    const action = body?.action; // 'APPROVE' | 'DECLINE'
    const notes = typeof body?.notes === 'string' ? body.notes.trim() : null;

    if (action !== 'APPROVE' && action !== 'DECLINE') {
      return NextResponse.json(
        { error: 'action must be either APPROVE or DECLINE' },
        { status: 400 }
      );
    }

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const existingAnswers =
      typeof booking.bookingAnswers === 'object' && booking.bookingAnswers !== null
        ? { ...(booking.bookingAnswers as Record<string, any>) }
        : {};

    const reqData = existingAnswers._cancellationRequest || {};
    const oldStatus = booking.status;

    if (action === 'APPROVE') {
      existingAnswers._cancellationRequest = {
        ...reqData,
        status: 'APPROVED',
        resolvedAt: new Date().toISOString(),
        resolutionNotes: notes,
      };

      const updated = await prisma.booking.update({
        where: { id: params.id },
        data: {
          status: 'CANCELLED',
          bookingAnswers: existingAnswers,
        },
      });

      const capturedPayment = await prisma.payment.findFirst({
        where: { bookingId: booking.id, status: 'CAPTURED' },
        orderBy: { createdAt: 'desc' },
      });

      if (capturedPayment && capturedPayment.amountMinor > 0) {
        let refundStatus = 'REQUESTED';
        if (capturedPayment.provider === 'PAYMOB' && capturedPayment.providerRef) {
          const provider = getPaymentGatewayProvider('PAYMOB');
          const refundRes = await provider.refund({
            providerRef: capturedPayment.providerRef,
            amountMinor: capturedPayment.amountMinor,
            currency: capturedPayment.currency,
            reason: notes || 'Admin approved cancellation',
          });
          refundStatus = refundRes.success ? 'PROCESSED' : 'FAILED';
        }
        await prisma.refund.create({
          data: {
            bookingId: booking.id,
            paymentId: capturedPayment.id,
            amountMinor: capturedPayment.amountMinor,
            currency: capturedPayment.currency,
            reason: notes || 'Admin approved cancellation',
            status: refundStatus,
          },
        });
        if (refundStatus === 'PROCESSED') {
          await prisma.payment.update({
            where: { id: capturedPayment.id },
            data: { status: 'REFUNDED' },
          });
        }
      }

      await writeAuditLog({
        actorRole: 'ADMIN',
        action: 'BOOKING_CANCELLATION_APPROVED',
        entityType: 'Booking',
        entityId: booking.id,
        before: { status: oldStatus },
        after: { status: 'CANCELLED', notes },
      });

      // Post in BookingConversation
      try {
        const conv = await prisma.bookingConversation.upsert({
          where: { bookingId: booking.id },
          create: { bookingId: booking.id },
          update: { lastMessageAt: new Date() },
        });

        await prisma.bookingMessage.create({
          data: {
            conversationId: conv.id,
            sender: 'SYSTEM',
            body: `[CANCELLATION APPROVED] The cancellation request was approved by the operations team. Booking reference ${booking.bookingReference} has been CANCELLED.${
              notes ? `\nNote: ${notes}` : ''
            }`,
          },
        });
      } catch (convErr) {
        console.warn('Failed to post cancellation approval to chat:', convErr);
      }

      // Fire notifications
      dispatchStatusChangeNotifications(booking.id, oldStatus, 'CANCELLED').catch((err) => {
        console.error('Status change notification failed:', err);
      });

      revalidateTag('analytics');
      revalidateTag('bookings');

      return NextResponse.json({ success: true, booking: updated });
    } else {
      // DECLINE
      existingAnswers._cancellationRequest = {
        ...reqData,
        status: 'DECLINED',
        resolvedAt: new Date().toISOString(),
        resolutionNotes: notes,
      };

      const updated = await prisma.booking.update({
        where: { id: params.id },
        data: {
          bookingAnswers: existingAnswers,
        },
      });

      await writeAuditLog({
        actorRole: 'ADMIN',
        action: 'BOOKING_CANCELLATION_DECLINED',
        entityType: 'Booking',
        entityId: booking.id,
        before: { status: oldStatus },
        after: { status: updated.status, notes },
      });

      // Post in BookingConversation
      try {
        const conv = await prisma.bookingConversation.upsert({
          where: { bookingId: booking.id },
          create: { bookingId: booking.id },
          update: { lastMessageAt: new Date() },
        });

        await prisma.bookingMessage.create({
          data: {
            conversationId: conv.id,
            sender: 'SYSTEM',
            body: `[CANCELLATION REVIEW] The cancellation request was reviewed and could not be approved per policy.${
              notes ? `\nDetails: ${notes}` : ''
            }\nYour booking remains confirmed. Please reach out via WhatsApp concierge for further assistance.`,
          },
        });
      } catch (convErr) {
        console.warn('Failed to post cancellation decline to chat:', convErr);
      }

      revalidateTag('analytics');
      revalidateTag('bookings');

      return NextResponse.json({ success: true, booking: updated });
    }
  } catch (error) {
    console.error('POST /api/admin/bookings/[id]/cancellation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

