import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { allocatePercentageBps } from '@/core/money/money';
import { isFeatureEnabled } from '@/core/flags/featureFlags';

export function hashIpOrUa(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

export async function recordAffiliateClick(params: {
  referralCode: string;
  ip: string;
  userAgent: string;
  landingPath?: string;
}) {
  if (!(await isFeatureEnabled('portal.affiliate'))) return null;

  const affiliate = await prisma.affiliateProfile.findUnique({
    where: { referralCode: params.referralCode.trim() },
    select: { id: true, status: true },
  });

  if (!affiliate || affiliate.status !== 'APPROVED') return null;

  const ipHash = hashIpOrUa(params.ip);
  const userAgentHash = hashIpOrUa(params.userAgent);

  // Deduplicate rapid repeated clicks from the same IP within 15 minutes
  const cutoff = new Date(Date.now() - 15 * 60 * 1000);
  const recent = await prisma.affiliateClick.findFirst({
    where: {
      affiliateId: affiliate.id,
      ipHash,
      createdAt: { gt: cutoff },
    },
    select: { id: true },
  });

  if (recent) return recent;

  return prisma.affiliateClick.create({
    data: {
      affiliateId: affiliate.id,
      referralCode: params.referralCode.trim(),
      ipHash,
      userAgentHash,
      landingPath: params.landingPath?.slice(0, 250) ?? null,
    },
  });
}

export async function recordAffiliateConversion(params: {
  referralCode: string;
  domain: 'EXPERIENCE' | 'STAY';
  bookingId: string;
  bookingReference: string;
  currency: string;
  bookingAmountMinor: bigint;
  customerUserId?: string | null;
}) {
  if (!(await isFeatureEnabled('portal.affiliate'))) return null;

  const affiliate = await prisma.affiliateProfile.findUnique({
    where: { referralCode: params.referralCode.trim() },
    select: { id: true, userId: true, status: true, commissionRateBps: true },
  });

  if (!affiliate || affiliate.status !== 'APPROVED') return null;

  // Prevent self-referral commission fraud
  if (params.customerUserId && affiliate.userId === params.customerUserId) {
    return null;
  }

  const idempotencyKey = `${params.domain}:${params.bookingId}`;
  const existing = await prisma.affiliateConversion.findUnique({
    where: { idempotencyKey },
  });
  if (existing) return existing;

  const commissionAmountMinor = allocatePercentageBps(
    params.bookingAmountMinor,
    affiliate.commissionRateBps,
  );

  return prisma.affiliateConversion.create({
    data: {
      affiliateId: affiliate.id,
      domain: params.domain,
      bookingId: params.bookingId,
      bookingReference: params.bookingReference,
      currency: params.currency,
      bookingAmountMinor: params.bookingAmountMinor,
      commissionAmountMinor,
      status: 'PENDING',
      idempotencyKey,
    },
  });
}

export async function getAffiliateBalanceMinor(affiliateId: string): Promise<bigint> {
  const [approvedSum, withdrawnSum] = await Promise.all([
    prisma.affiliateConversion.aggregate({
      where: { affiliateId, status: { in: ['APPROVED', 'PAID'] } },
      _sum: { commissionAmountMinor: true },
    }),
    prisma.payoutWithdrawal.aggregate({
      where: {
        ownerType: 'AFFILIATE',
        affiliateId,
        status: { in: ['REQUESTED', 'APPROVED', 'PAID'] },
      },
      _sum: { amountMinor: true },
    }),
  ]);

  const earned = approvedSum._sum.commissionAmountMinor ?? BigInt(0);
  const withdrawn = withdrawnSum._sum.amountMinor ?? BigInt(0);
  return earned > withdrawn ? earned - withdrawn : BigInt(0);
}
