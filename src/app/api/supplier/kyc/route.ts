import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';
import { sanitizeText } from '@/utils/sanitize';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) return NextResponse.json({ error: 'Supplier profile not found' }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const rawDocs = Array.isArray(body.verificationDocs) ? body.verificationDocs : [];
    const verificationDocs = rawDocs
      .filter((u: unknown): u is string => typeof u === 'string' && /^https:\/\/.+/.test(u.trim()))
      .map((u: string) => u.trim().slice(0, 500))
      .slice(0, 5);

    const verificationNotes =
      typeof body.verificationNotes === 'string'
        ? sanitizeText(body.verificationNotes, 500)
        : profile.verificationNotes;

    const updated = await prisma.supplierProfile.update({
      where: { id: profile.id },
      data: {
        verificationDocs,
        verificationNotes,
      },
    });

    return NextResponse.json({ profile: updated });
  } catch (err) {
    console.error('[POST /api/supplier/kyc] Error:', err);
    return NextResponse.json({ error: 'Failed to save KYC documents' }, { status: 500 });
  }
}
