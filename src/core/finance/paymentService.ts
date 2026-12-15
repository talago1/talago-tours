import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { recordAuditLog } from '@/core/audit/auditLog';

export async function initiatePaymentRecord(params: {
  domain: 'EXPERIENCE' | 'STAY';
  bookingId: string;
  bookingReference: string;
  provider: string;
  providerReference?: string | null;
  currency: string;
  amountMinor: bigint;
}) {
  return prisma.paymentRecord.create({
    data: {
      domain: params.domain,
      bookingId: params.bookingId,
      bookingReference: params.bookingReference,
      provider: params.provider,
      providerReference: params.providerReference ?? null,
      currency: params.currency.toUpperCase(),
      amountMinor: params.amountMinor,
      status: 'INITIATED',
      verifiedViaWebhook: false,
    },
  });
}

/**
 * Only server-side verified webhooks or authorized admin settlement may mark a payment VERIFIED.
 * Updates paidAmountMinor, remainingBalanceMinor, and booking status transactionally.
 */
export async function settleVerifiedPayment(params: {
  paymentId: string;
  providerReference?: string | null;
  webhookPayload?: Prisma.InputJsonValue;
  verifiedViaWebhook: boolean;
  actorId?: string | null;
}) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.paymentRecord.findUnique({
      where: { id: params.paymentId },
    });
    if (!payment) throw new Error('Payment record not found');
    if (payment.status === 'VERIFIED') return payment;

    const updatedPayment = await tx.paymentRecord.update({
      where: { id: payment.id },
      data: {
        status: 'VERIFIED',
        verifiedViaWebhook: params.verifiedViaWebhook,
        providerReference: params.providerReference ?? payment.providerReference,
        webhookPayloadJson: params.webhookPayload ?? undefined,
      },
    });

    if (payment.domain === 'EXPERIENCE') {
      const booking = await tx.experienceBooking.findUniqueOrThrow({
        where: { id: payment.bookingId },
      });
      const newPaid = booking.paidAmountMinor + payment.amountMinor;
      const remaining = booking.totalAmountMinor > newPaid ? booking.totalAmountMinor - newPaid : BigInt(0);

      await tx.experienceBooking.update({
        where: { id: booking.id },
        data: {
          paidAmountMinor: newPaid,
          remainingBalanceMinor: remaining,
          status: 'CONFIRMED',
          confirmedAt: booking.confirmedAt ?? new Date(),
          expiresAt: null,
        },
      });
    } else if (payment.domain === 'STAY') {
      const booking = await tx.stayBooking.findUniqueOrThrow({
        where: { id: payment.bookingId },
      });
      const newPaid = booking.paidAmountMinor + payment.amountMinor;
      const remaining = booking.totalAmountMinor > newPaid ? booking.totalAmountMinor - newPaid : BigInt(0);

      await tx.stayBooking.update({
        where: { id: booking.id },
        data: {
          paidAmountMinor: newPaid,
          remainingBalanceMinor: remaining,
          status: 'CONFIRMED',
          confirmedAt: booking.confirmedAt ?? new Date(),
          expiresAt: null,
        },
      });
    }

    await recordAuditLog({
      actorId: params.actorId ?? null,
      actorType: params.verifiedViaWebhook ? 'SYSTEM' : 'ADMIN',
      action: 'PAYMENT_VERIFIED',
      entityType: 'PaymentRecord',
      entityId: payment.id,
      metadata: {
        domain: payment.domain,
        bookingId: payment.bookingId,
        amountMinor: payment.amountMinor.toString(),
      },
    });

    return updatedPayment;
  });
}

export async function recordRefund(params: {
  paymentId: string;
  amountMinor: bigint;
  reason?: string | null;
  adminActorId?: string | null;
}) {
  const payment = await prisma.paymentRecord.findUnique({
    where: { id: params.paymentId },
  });
  if (!payment || payment.status !== 'VERIFIED') {
    throw new Error('Only verified payments can be refunded');
  }
  if (params.amountMinor <= BigInt(0) || params.amountMinor > payment.amountMinor) {
    throw new Error('Invalid refund amount');
  }

  const refund = await prisma.refundRecord.create({
    data: {
      paymentId: payment.id,
      currency: payment.currency,
      amountMinor: params.amountMinor,
      reason: params.reason ?? null,
      status: 'PROCESSED',
      processedById: params.adminActorId ?? 'admin',
    },
  });

  await recordAuditLog({
    actorId: params.adminActorId ?? null,
    actorType: 'ADMIN',
    action: 'REFUND_PROCESSED',
    entityType: 'RefundRecord',
    entityId: refund.id,
    metadata: {
      paymentId: payment.id,
      amountMinor: params.amountMinor.toString(),
    },
  });

  return refund;
}
