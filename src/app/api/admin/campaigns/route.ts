import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const campaigns = await prisma.promoCode.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        code: true,
        discountType: true,
        discountMinor: true,
        discountBps: true,
        currency: true,
        minBookingMinor: true,
        maxUses: true,
        usedCount: true,
        expiresAt: true,
        isActive: true,
        createdAt: true,
      },
    });

    const serialized = campaigns.map((c) => ({
      ...c,
      discountValue: c.discountType === 'PERCENTAGE' ? c.discountBps / 100 : c.discountMinor / 100,
      minBookingValue: c.minBookingMinor / 100,
    }));

    return NextResponse.json({ campaigns: serialized });
  } catch (error) {
    console.error('[GET /api/admin/campaigns] error:', error);
    return NextResponse.json({ error: 'Failed to fetch campaigns' }, { status: 500 });
  }
}
