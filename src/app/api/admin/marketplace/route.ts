import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [suppliers, affiliates, payouts, supplierListings] = await Promise.all([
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
      prisma.tour.findMany({
        where: { supplierId: { not: null } },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          slug: true,
          vertical: true,
          status: true,
          basePriceMinor: true,
          currency: true,
          translations: true,
          createdAt: true,
          supplier: { select: { companyName: true, verificationStatus: true } },
          destination: { select: { name: true } },
        },
      }),
    ]);

    return NextResponse.json({
      suppliers,
      affiliates,
      payouts: payouts.map((p) => ({ ...p, amountUSD: p.amountMinor / 100 })),
      supplierListings: supplierListings.map((l) => ({
        ...l,
        basePriceUSD: l.basePriceMinor / 100,
      })),
    });
  } catch (err) {
    console.error('[GET /api/admin/marketplace] Error:', err);
    return NextResponse.json({ error: 'Failed to load marketplace data' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { entityType, id, status, commissionRate, tier, isSuperhost } = body;

    if (!id || !entityType) {
      return NextResponse.json({ error: 'Missing entityType or id' }, { status: 400 });
    }

    if (entityType === 'SUPPLIER') {
      const data: Record<string, unknown> = {};
      if (status && ['PENDING', 'VERIFIED', 'SUSPENDED'].includes(status)) {
        data.verificationStatus = status;
        if (status === 'SUSPENDED') data.isSuperhost = false;
      }
      if (typeof isSuperhost === 'boolean') data.isSuperhost = isSuperhost;
      if (commissionRate !== undefined) data.commissionRate = Number(commissionRate);
      const updated = await prisma.supplierProfile.update({ where: { id }, data });
      revalidateTag('tours');
      revalidateTag('homepage');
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

    if (entityType === 'LISTING') {
      if (!status || !['ACTIVE', 'PENDING_REVIEW', 'HIDDEN', 'DRAFT'].includes(status)) {
        return NextResponse.json({ error: 'Invalid listing status' }, { status: 400 });
      }
      const updated = await prisma.tour.update({
        where: { id },
        data: { status },
        select: { id: true, slug: true, status: true },
      });
      revalidateTag('tours');
      revalidateTag('destinations');
      return NextResponse.json({ updated });
    }

    return NextResponse.json({ error: 'Unsupported entityType' }, { status: 400 });
  } catch (err) {
    console.error('[PATCH /api/admin/marketplace] Error:', err);
    return NextResponse.json({ error: 'Failed to update marketplace entity' }, { status: 500 });
  }
}
