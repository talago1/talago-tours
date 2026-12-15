import { NextRequest, NextResponse } from 'next/server';
import { recordAffiliateClick } from '@/core/affiliate/affiliateService';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const referralCode = typeof body?.referralCode === 'string' ? body.referralCode.trim() : '';
    if (!referralCode) {
      return NextResponse.json({ error: 'referralCode is required' }, { status: 400 });
    }

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    const click = await recordAffiliateClick({
      referralCode,
      ip,
      userAgent,
      landingPath: typeof body?.landingPath === 'string' ? body.landingPath : undefined,
    });

    return NextResponse.json({ tracked: Boolean(click) });
  } catch {
    return NextResponse.json({ tracked: false });
  }
}
