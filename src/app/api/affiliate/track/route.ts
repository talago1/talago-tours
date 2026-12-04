import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const code = String(body.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 16);

    if (code.length < 3) {
      return NextResponse.json({ tracked: false });
    }

    const updated = await prisma.affiliateProfile.updateMany({
      where: { referralCode: code, status: 'VERIFIED' },
      data: { totalClicks: { increment: 1 } },
    });

    return NextResponse.json({ tracked: updated.count > 0 });
  } catch {
    return NextResponse.json({ tracked: false });
  }
}
