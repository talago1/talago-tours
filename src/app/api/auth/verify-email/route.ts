import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthContext } from '@/core/auth/rbac';
import { createAuthChallenge, consumeAuthChallengeByToken } from '@/core/auth/challenges';
import { adoptOwnedBookings } from '@/server/customerBookings';
import { recordAuditLog, getRequestIp } from '@/core/audit/auditLog';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/verify-email
 * Issues an email verification challenge for the authenticated user (or explicit email).
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthContext(request);
    if (!auth.authenticated || !auth.userId) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const profile = await prisma.customerProfile.findUnique({
      where: { id: auth.userId },
      select: { id: true, email: true, emailVerifiedAt: true },
    });

    if (!profile || !profile.email || profile.email.endsWith('@noreply.talago.com')) {
      return NextResponse.json({ error: 'A valid account email is required' }, { status: 400 });
    }

    if (profile.emailVerifiedAt) {
      return NextResponse.json({ alreadyVerified: true });
    }

    const challenge = await createAuthChallenge({
      userId: profile.id,
      channel: 'EMAIL_VERIFY',
      identifier: profile.email.toLowerCase().trim(),
      ttlMinutes: 60,
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const verifyUrl = `${baseUrl}/api/auth/verify-email?token=${challenge.rawToken}`;

    // Dispatch verification email via existing email service when configured
    try {
      const { sendEmail } = await import('@/lib/email');
      await sendEmail({
        to: profile.email,
        subject: 'Verify your TALAGO email address',
        html: `<p>Confirm your email address for TALAGO by clicking the link below:</p><p><a href="${verifyUrl}">Verify Email</a></p><p>This link expires in 60 minutes.</p>`,
      });
    } catch (err) {
      console.warn('[verify-email] Email dispatch skipped/failed:', err);
    }

    return NextResponse.json({
      sent: true,
      expiresAt: challenge.expiresAt.toISOString(),
    });
  } catch (err) {
    console.error('[POST /api/auth/verify-email] Error:', err);
    return NextResponse.json({ error: 'Failed to create verification link' }, { status: 500 });
  }
}

/**
 * GET /api/auth/verify-email?token=...
 * Consumes the email verification token, marks emailVerifiedAt, and safely links bookings.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')?.trim();
  if (!token) {
    return NextResponse.json({ error: 'Verification token is required' }, { status: 400 });
  }

  const challenge = await consumeAuthChallengeByToken({
    channel: 'EMAIL_VERIFY',
    rawToken: token,
  });

  if (!challenge || !challenge.userId) {
    return NextResponse.json({ error: 'Invalid or expired verification token' }, { status: 400 });
  }

  const now = new Date();
  const profile = await prisma.customerProfile.update({
    where: { id: challenge.userId },
    data: { emailVerifiedAt: now, isShadow: false },
  });

  // Safe account linking: email ownership is now cryptographically verified
  await adoptOwnedBookings({
    profileId: profile.id,
    emails: [challenge.identifier],
    phones: [],
  }).catch(() => {});

  await recordAuditLog({
    actorId: profile.id,
    actorType: 'CUSTOMER',
    action: 'EMAIL_VERIFIED',
    entityType: 'CustomerProfile',
    entityId: profile.id,
    ipAddress: getRequestIp(request),
  });

  return NextResponse.json({
    verified: true,
    emailVerifiedAt: now.toISOString(),
  });
}
