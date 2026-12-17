import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseSettingValue, serializeSettingValue } from '@/lib/systemSettings';
import { isAdminRequest } from '@/utils/adminAuth';
import type { AffiliateProfile, AffiliatePayoutRequest } from '@/app/api/affiliate/route';

export const dynamic = 'force-dynamic';

const AFFILIATES_KEY = 'affiliate_profiles';
const PAYOUTS_KEY = 'affiliate_payouts';

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [profilesRow, payoutsRow] = await Promise.all([
    prisma.systemSetting.findUnique({ where: { key: AFFILIATES_KEY } }),
    prisma.systemSetting.findUnique({ where: { key: PAYOUTS_KEY } }),
  ]);

  const profiles = profilesRow ? parseSettingValue<AffiliateProfile[]>(profilesRow.value, []) : [];
  const payouts = payoutsRow ? parseSettingValue<AffiliatePayoutRequest[]>(payoutsRow.value, []) : [];

  return NextResponse.json({
    affiliates: profiles.map(({ tokenHash: _th, ...rest }) => rest),
    payouts,
  });
}

export async function PATCH(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (body.kind === 'payout') {
      const payoutsRow = await prisma.systemSetting.findUnique({ where: { key: PAYOUTS_KEY } });
      const payouts = payoutsRow ? parseSettingValue<AffiliatePayoutRequest[]>(payoutsRow.value, []) : [];
      const next = payouts.map((p) => (p.id === body.id ? { ...p, status: body.status } : p));
      await prisma.systemSetting.upsert({
        where: { key: PAYOUTS_KEY },
        create: { key: PAYOUTS_KEY, value: serializeSettingValue(next) },
        update: { value: serializeSettingValue(next) },
      });
      return NextResponse.json({ updated: true });
    }

    const profilesRow = await prisma.systemSetting.findUnique({ where: { key: AFFILIATES_KEY } });
    const profiles = profilesRow ? parseSettingValue<AffiliateProfile[]>(profilesRow.value, []) : [];
    const next = profiles.map((p) => (p.id === body.id ? { ...p, status: body.status } : p));
    await prisma.systemSetting.upsert({
      where: { key: AFFILIATES_KEY },
      create: { key: AFFILIATES_KEY, value: serializeSettingValue(next) },
      update: { value: serializeSettingValue(next) },
    });
    return NextResponse.json({ updated: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Update failed' }, { status: 400 });
  }
}
