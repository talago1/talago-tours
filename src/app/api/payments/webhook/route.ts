import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPaymobEnv } from '@/lib/env';
import { createHash } from 'crypto';
import { getPaymentGatewayProvider } from '@/lib/payments/paymob';
import type { WebhookPayload, PaymentGatewayLog, WebhookResponse } from '@/types/payment';

function buildLog(webhook: WebhookPayload, hmacValidated: boolean): PaymentGatewayLog {
  return {
    transactionId: webhook.obj.id,
    amountCents: webhook.obj.amount_cents,
    currency: webhook.obj.currency,
    success: webhook.obj.success,
    pending: webhook.obj.pending,
    merchantOrderId: webhook.obj.order.merchant_order_id,
    hmacValidated,
    timestamp: new Date().toISOString(),
    rawResponse: webhook,
  };
}

export async function POST(request: NextRequest) {
  try {
    verifyPaymobEnv();
  } catch {
    return NextResponse.json(
      { error: 'Payment gateway not configured' },
      { status: 500 }
    );
  }

  try {
    const rawBody = await request.text();
    const body: WebhookPayload = JSON.parse(rawBody);
    const provider = getPaymentGatewayProvider('PAYMOB');
    const verification = provider.verifyWebhook({
      rawBody,
      signature: body.hmac || '',
      payload: body as unknown as Record<string, unknown>,
    });

    if (!verification.valid) {
      return NextResponse.json(
        { error: 'Invalid HMAC signature' },
        { status: 401 }
      );
    }

    const merchantOrderId = body.obj.order.merchant_order_id;

    const booking = await prisma.booking.findUnique({
      where: { bookingReference: merchantOrderId },
      include: { tour: { select: { translations: true, slug: true } } },
    });

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    const logEntry = buildLog(body, true);
    const rawPayloadHash = createHash('sha256').update(rawBody).digest('hex');

    if (verification.status === 'CAPTURED') {
      const updatedCount = await prisma.$transaction(async (tx) => {
        const { count } = await tx.booking.updateMany({
          where: {
            id: booking.id,
            paymentStatus: { not: 'PAID' },
          },
          data: {
            paymentStatus: 'PAID',
            status: 'CONFIRMED',
            paymentGatewayLogs: [
              ...(Array.isArray(booking.paymentGatewayLogs) ? booking.paymentGatewayLogs : []),
              logEntry,
            ] as any,
          },
        });
        if (count > 0) {
          await tx.payment.updateMany({
            where: { bookingId: booking.id, status: { not: 'CAPTURED' } },
            data: {
              status: 'CAPTURED',
              providerRef: verification.providerRef ?? undefined,
              rawPayloadHash,
              capturedAt: new Date(),
            },
          });
        }
        return count;
      });

      if (updatedCount === 0) {
        return NextResponse.json({
          status: 'ignored',
          reason: 'Booking already paid',
        } satisfies WebhookResponse);
      }

      // Send branded booking confirmation email (non-fatal)
      if (booking.customerEmail && (process.env.RESEND_API_KEY || process.env.BREVO_API_KEY)) {
        try {
          const { sendBookingConfirmationEmail } = await import('@/lib/email');
          const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://talago.com';
          const tourTranslations = booking.tour?.translations as Record<string, { title?: string }> | null;
          const tourName =
            (tourTranslations && (tourTranslations[booking.language]?.title || tourTranslations.en?.title)) ||
            booking.tour?.slug ||
            'Your Tour';

          await sendBookingConfirmationEmail(booking.customerEmail, {
            customerName: booking.customerName,
            tourName,
            bookingReference: booking.bookingReference,
            travelDate: booking.travelDate.toLocaleDateString('en-US', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
            }),
            guestCount: booking.guestCount,
            totalPriceUSD: booking.totalMinor / 100,
            confirmationUrl: `${SITE_URL}/booking/${booking.accessToken}`,
          });
        } catch (emailErr) {
          console.warn('[webhook] Confirmation email non-fatal error:', emailErr);
        }
      }

      return NextResponse.json({
        status: 'accepted',
        bookingReference: merchantOrderId,
        paymentStatus: 'PAID',
      } satisfies WebhookResponse);
    }

    // Failed payment — log and mark payment failed if not yet paid
    await prisma.$transaction(async (tx) => {
      await tx.booking.updateMany({
        where: {
          id: booking.id,
          paymentStatus: { not: 'PAID' },
        },
        data: {
          paymentStatus: 'FAILED',
          paymentGatewayLogs: [
            ...(Array.isArray(booking.paymentGatewayLogs) ? booking.paymentGatewayLogs : []),
            logEntry,
          ] as any,
        },
      });
      await tx.payment.updateMany({
        where: { bookingId: booking.id, status: 'PENDING' },
        data: { status: 'FAILED', rawPayloadHash },
      });
    });

    return NextResponse.json({
      status: 'failed',
      bookingReference: merchantOrderId,
      paymentStatus: 'FAILED',
    } satisfies WebhookResponse);
  } catch (error) {
    console.error('Webhook processing error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
