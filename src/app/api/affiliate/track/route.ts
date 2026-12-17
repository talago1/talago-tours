import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseSettingValue, serializeSettingValue } from '@/lib/systemSettings';
import type { AffiliateProfile } from '../route';

export const dynamic = 'force-dynamic';

const AFFILIATES_KEY = 'affiliate_profiles';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const refCode = String(body?.ref || '').trim().toUpperCase();
    if (!refCode) return NextResponse.json({ tracked: false });

    const modSetting = await prisma.systemSetting.findUnique({ where: { key: 'modules' } });
    const mods = modSetting ? parseSettingValue<Record<string, unknown>>(modSetting.value, {}) : {};
    if (mods.affiliates !== true) return NextResponse.json({ tracked: false });

    const profilesRow = await prisma.systemSetting.findUnique({ where: { key: AFFILIATES_KEY } });
    if (!profilesRow) return NextResponse.json({ tracked: false });

    const profiles = parseSettingValue<AffiliateProfile[]>(profilesRow.value, []);
    const idx = profiles.findIndex((p) => p.code.toUpperCase() === refCode && p.status === 'ACTIVE');
    if (idx === -1) return NextResponse.json({ tracked: false });

    profiles[idx] = { ...profiles[idx], clicks: (profiles[idx].clicks || 0) + 1 };
    await prisma.systemSetting.update({
      where: { key: AFFILIATES_KEY },
      data: { value: serializeSettingValue(profiles) },
    });

    const response = NextResponse.json({ tracked: true, code: refCode });
    response.cookies.set('talago_ref', refCode, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    return NextResponse.json({ tracked: false });
  }
}
