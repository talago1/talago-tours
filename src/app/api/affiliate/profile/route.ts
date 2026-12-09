import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';
import { DEFAULT_SETTINGS } from '@/lib/systemSettings';

export const dynamic = 'force-dynamic';

function sanitizeReferralCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 16);
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.affiliateProfile.findUnique({
      where: { userId: session.id },
      include: {
        referrals: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        payouts: {
          orderBy: { createdAt: 'desc' },
          take: 25,
        },
      },
    });

    if (!profile) {
      return NextResponse.json({ profile: null, summary: null });
    }

    const approvedReferrals = profile.referrals.filter((r) => r.status === 'APPROVED' || r.status === 'PAID');
    const pendingCommissionUSD = profile.referrals
      .filter((r) => r.status === 'PENDING')
      .reduce((sum, r) => sum + r.commissionMinor / 100, 0);
    const approvedCommissionUSD = approvedReferrals.reduce((sum, r) => sum + r.commissionMinor / 100, 0);
    const totalPaidOrRequestedUSD = profile.payouts
      .filter((p) => p.status !== 'REJECTED')
      .reduce((sum, p) => sum + p.amountMinor / 100, 0);

    return NextResponse.json({
      profile,
      summary: {
        totalClicks: profile.totalClicks,
        totalBookings: profile.referrals.length,
        commissionRate: profile.commissionRate ?? DEFAULT_SETTINGS.modules.defaultAffiliateCommissionPercent ?? 8,
        pendingCommissionUSD: Math.round(pendingCommissionUSD * 100) / 100,
        approvedCommissionUSD: Math.round(approvedCommissionUSD * 100) / 100,
        availablePayoutUSD: Math.max(0, Math.round((approvedCommissionUSD - totalPaidOrRequestedUSD) * 100) / 100),
      },
    });
  } catch (err) {
    console.error('[GET /api/affiliate/profile] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const agencyName = String(body.agencyName || '').trim();
    const payoutMethod = body.payoutMethod ? String(body.payoutMethod).trim() : 'BANK_TRANSFER';
    const rawCode = String(body.referralCode || agencyName || session.name || 'AGENT');
    let referralCode = sanitizeReferralCode(rawCode);
    if (referralCode.length < 4) {
      referralCode = `TLG${Math.floor(1000 + Math.random() * 9000)}`;
    }

    if (!agencyName) {
      return NextResponse.json({ error: 'Agency or partner name is required' }, { status: 400 });
    }

    const existing = await prisma.affiliateProfile.findUnique({ where: { userId: session.id } });
    if (existing) {
      const updated = await prisma.affiliateProfile.update({
        where: { userId: session.id },
        data: { agencyName, payoutMethod },
      });
      return NextResponse.json({ profile: updated });
    }

    const codeTaken = await prisma.affiliateProfile.findUnique({ where: { referralCode } });
    if (codeTaken) {
      referralCode = `${referralCode.slice(0, 10)}${Math.floor(100 + Math.random() * 899)}`;
    }

    const profile = await prisma.affiliateProfile.create({
      data: {
        userId: session.id,
        agencyName,
        referralCode,
        payoutMethod,
        status: 'VERIFIED',
      },
    });

    return NextResponse.json({ profile });
  } catch (err) {
    console.error('[POST /api/affiliate/profile] Error:', err);
    return NextResponse.json({ error: 'Failed to save affiliate profile' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.affiliateProfile.findUnique({ where: { userId: session.id } });
    if (!profile) {
      return NextResponse.json({ error: 'Affiliate profile not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const amountUSD = Number(body.amountUSD || 0);
    if (!isFinite(amountUSD) || amountUSD <= 0) {
      return NextResponse.json({ error: 'Invalid payout amount' }, { status: 400 });
    }

    const payout = await prisma.payoutRequest.create({
      data: {
        recipientType: 'AFFILIATE',
        affiliateId: profile.id,
        amountMinor: Math.round(amountUSD * 100),
        method: profile.payoutMethod || 'BANK_TRANSFER',
        notes: body.notes ? String(body.notes).trim() : null,
      },
    });

    return NextResponse.json({ payout });
  } catch (err) {
    console.error('[PATCH /api/affiliate/profile] Error:', err);
    return NextResponse.json({ error: 'Failed to request payout' }, { status: 500 });
  }
}
