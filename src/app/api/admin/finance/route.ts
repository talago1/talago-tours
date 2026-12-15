import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/core/auth/rbac';
import { parseMoneyToMinor } from '@/core/money/money';
import { recordRefund, settleVerifiedPayment } from '@/core/finance/paymentService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requirePermission(request, 'finance.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [expAgg, stayAgg, payments, refunds, withdrawals] = await Promise.all([
    prisma.experienceBooking.aggregate({
      where: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
      _sum: {
        totalAmountMinor: true,
        paidAmountMinor: true,
        platformFeeMinor: true,
        supplierNetMinor: true,
      },
      _count: { id: true },
    }),
    prisma.stayBooking.aggregate({
      where: { status: { in: ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'] } },
      _sum: {
        totalAmountMinor: true,
        paidAmountMinor: true,
        platformFeeMinor: true,
        supplierNetMinor: true,
      },
      _count: { id: true },
    }),
    prisma.paymentRecord.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.refundRecord.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.payoutWithdrawal.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
  ]);

  return NextResponse.json({
    summary: {
      experienceBookingsCount: expAgg._count.id,
      experienceTotalMinor: (expAgg._sum.totalAmountMinor ?? BigInt(0)).toString(),
      experiencePlatformFeeMinor: (expAgg._sum.platformFeeMinor ?? BigInt(0)).toString(),
      stayBookingsCount: stayAgg._count.id,
      stayTotalMinor: (stayAgg._sum.totalAmountMinor ?? BigInt(0)).toString(),
      stayPlatformFeeMinor: (stayAgg._sum.platformFeeMinor ?? BigInt(0)).toString(),
    },
    payments: payments.map((p) => ({ ...p, amountMinor: p.amountMinor.toString() })),
    refunds: refunds.map((r) => ({ ...r, amountMinor: r.amountMinor.toString() })),
    withdrawals: withdrawals.map((w) => ({ ...w, amountMinor: w.amountMinor.toString() })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, 'finance.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body?.action === 'verifyPayment') {
      const payment = await settleVerifiedPayment({
        paymentId: String(body.paymentId),
        providerReference: body.providerReference ?? null,
        verifiedViaWebhook: false,
        actorId: auth.userId,
      });
      return NextResponse.json({
        payment: { ...payment, amountMinor: payment.amountMinor.toString() },
      });
    }

    if (body?.action === 'refund') {
      const refund = await recordRefund({
        paymentId: String(body.paymentId),
        amountMinor: parseMoneyToMinor(body.amount || '0', body.currency || 'USD'),
        reason: body.reason ?? null,
        adminActorId: auth.userId,
      });
      return NextResponse.json({
        refund: { ...refund, amountMinor: refund.amountMinor.toString() },
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Finance action failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
