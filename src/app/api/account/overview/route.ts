import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/core/auth/rbac';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth || !auth.userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const [profile, experienceBookings, stayBookings, propertyEnquiries, threads] =
    await Promise.all([
      prisma.customerProfile.findUnique({
        where: { id: auth.userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          preferredLocale: true,
          preferredCurrency: true,
        },
      }),
      prisma.experienceBooking.findMany({
        where: { customerId: auth.userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.stayBooking.findMany({
        where: { customerId: auth.userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.propertyEnquiry.findMany({
        where: { customerId: auth.userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.platformThread.findMany({
        where: { customerId: auth.userId },
        orderBy: { lastMessageAt: 'desc' },
        take: 20,
      }),
    ]);

  return NextResponse.json({
    profile,
    experienceBookings: experienceBookings.map((b) => ({
      ...b,
      totalAmountMinor: b.totalAmountMinor.toString(),
      paidAmountMinor: b.paidAmountMinor.toString(),
      remainingBalanceMinor: b.remainingBalanceMinor.toString(),
      platformFeeMinor: b.platformFeeMinor.toString(),
      supplierNetMinor: b.supplierNetMinor.toString(),
      affiliateCommissionMinor: b.affiliateCommissionMinor.toString(),
    })),
    stayBookings: stayBookings.map((b) => ({
      ...b,
      totalAmountMinor: b.totalAmountMinor.toString(),
      paidAmountMinor: b.paidAmountMinor.toString(),
      remainingBalanceMinor: b.remainingBalanceMinor.toString(),
      platformFeeMinor: b.platformFeeMinor.toString(),
      supplierNetMinor: b.supplierNetMinor.toString(),
      affiliateCommissionMinor: b.affiliateCommissionMinor.toString(),
    })),
    propertyEnquiries,
    threads,
  });
}
