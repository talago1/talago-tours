import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [suppliers, affiliates, payouts] = await Promise.all([
      prisma.supplierProfile.findMany({
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { tours: true } } },
      }),
      prisma.affiliateProfile.findMany({
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { referrals: true } } },
      }),
      prisma.payoutRequest.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          supplier: { select: { companyName: true, contactEmail: true } },
          affiliate: { select: { agencyName: true, referralCode: true } },
        },
      }),
    ]);

    return NextResponse.json({ suppliers, affiliates, payouts });
  } catch (err) {
    console.error('[GET /api/admin/marketplace] Error:', err);
    return NextResponse.json({ error: 'Failed to load marketplace data' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { entityType, id, status, commissionRate, tier } = body;

    if (!id || !entityType) {
      return NextResponse.json({ error: 'Missing entityType or id' }, { status: 400 });
    }

    if (entityType === 'SUPPLIER') {
      const data: Record<string, unknown> = {};
      if (status && ['PENDING', 'VERIFIED', 'SUSPENDED'].includes(status)) data.verificationStatus = status;
      if (commissionRate !== undefined) data.commissionRate = Number(commissionRate);
      const updated = await prisma.supplierProfile.update({ where: { id }, data });
      return NextResponse.json({ updated });
    }

    if (entityType === 'AFFILIATE') {
      const data: Record<string, unknown> = {};
      if (status && ['PENDING', 'VERIFIED', 'SUSPENDED'].includes(status)) data.status = status;
      if (tier && ['STANDARD', 'PRO', 'AGENCY'].includes(tier)) data.tier = tier;
      if (commissionRate !== undefined) data.commissionRate = Number(commissionRate);
      const updated = await prisma.affiliateProfile.update({ where: { id }, data });
      return NextResponse.json({ updated });
    }

    if (entityType === 'PAYOUT') {
      const data: Record<string, unknown> = {};
      if (status && ['REQUESTED', 'PROCESSING', 'PAID', 'REJECTED'].includes(status)) {
        data.status = status;
        if (status === 'PAID') data.processedAt = new Date();
      }
      const updated = await prisma.payoutRequest.update({ where: { id }, data });
      return NextResponse.json({ updated });
    }

    return NextResponse.json({ error: 'Unsupported entityType' }, { status: 400 });
  } catch (err) {
    console.error('[PATCH /api/admin/marketplace] Error:', err);
    return NextResponse.json({ error: 'Failed to update marketplace entity' }, { status: 500 });
  }
}
