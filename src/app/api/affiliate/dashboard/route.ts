import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { requireAuth } from '@/core/auth/rbac';
import { getAffiliateBalanceMinor } from '@/core/affiliate/affiliateService';
import { parseMoneyToMinor } from '@/core/money/money';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await isFeatureEnabled('portal.affiliate'))) {
    return NextResponse.json({ error: 'Affiliate portal is currently disabled' }, { status: 403 });
  }

  const auth = await requireAuth(request);
  if (!auth || !auth.userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const affiliate = await prisma.affiliateProfile.findUnique({
    where: { userId: auth.userId },
  });

  if (!affiliate) {
    return NextResponse.json({ affiliate: null });
  }

  const [clicksCount, conversions, withdrawals, availableBalanceMinor] = await Promise.all([
    prisma.affiliateClick.count({ where: { affiliateId: affiliate.id } }),
    prisma.affiliateConversion.findMany({
      where: { affiliateId: affiliate.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.payoutWithdrawal.findMany({
      where: { ownerType: 'AFFILIATE', affiliateId: affiliate.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    getAffiliateBalanceMinor(affiliate.id),
  ]);

  return NextResponse.json({
    affiliate,
    clicksCount,
    availableBalanceMinor: availableBalanceMinor.toString(),
    conversions: conversions.map((c) => ({
      ...c,
      bookingAmountMinor: c.bookingAmountMinor.toString(),
      commissionAmountMinor: c.commissionAmountMinor.toString(),
    })),
    withdrawals: withdrawals.map((w) => ({
      ...w,
      amountMinor: w.amountMinor.toString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  if (!(await isFeatureEnabled('portal.affiliate'))) {
    return NextResponse.json({ error: 'Affiliate portal is currently disabled' }, { status: 403 });
  }

  const auth = await requireAuth(request);
  if (!auth || !auth.userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body?.action === 'registerAffiliate') {
      const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : '';
      if (!displayName) {
        return NextResponse.json({ error: 'displayName is required' }, { status: 400 });
      }
      const referralCode = `TLG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const affiliate = await prisma.affiliateProfile.upsert({
        where: { userId: auth.userId },
        create: {
          userId: auth.userId,
          displayName,
          referralCode,
          websiteUrl: body?.websiteUrl ?? null,
          status: 'PENDING',
        },
        update: {
          displayName,
          websiteUrl: body?.websiteUrl ?? undefined,
        },
      });
      return NextResponse.json({ affiliate }, { status: 201 });
    }

    if (body?.action === 'requestWithdrawal') {
      const affiliate = await prisma.affiliateProfile.findUnique({
        where: { userId: auth.userId },
      });
      if (!affiliate || affiliate.status !== 'APPROVED') {
        return NextResponse.json({ error: 'Approved affiliate profile required' }, { status: 403 });
      }

      const amountMinor = parseMoneyToMinor(body.amount || '0', 'USD');
      if (amountMinor <= BigInt(0)) {
        return NextResponse.json({ error: 'Positive withdrawal amount required' }, { status: 400 });
      }

      const balance = await getAffiliateBalanceMinor(affiliate.id);
      if (amountMinor > balance) {
        return NextResponse.json({ error: 'Insufficient approved commission balance' }, { status: 400 });
      }

      const withdrawal = await prisma.payoutWithdrawal.create({
        data: {
          ownerType: 'AFFILIATE',
          affiliateId: affiliate.id,
          currency: 'USD',
          amountMinor,
          payoutMethod: String(body.payoutMethod || 'BANK_TRANSFER'),
          status: 'REQUESTED',
        },
      });

      return NextResponse.json(
        { withdrawal: { ...withdrawal, amountMinor: withdrawal.amountMinor.toString() } },
        { status: 201 },
      );
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Affiliate operation failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
