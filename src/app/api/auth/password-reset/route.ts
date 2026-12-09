import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { supabaseAdmin } from '@/lib/supabase/server';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { createAuthChallenge, consumeAuthChallengeByToken } from '@/core/auth/challenges';
import { recordAuditLog, getRequestIp } from '@/core/audit/auditLog';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/password-reset
 * - { action: 'request', email } -> creates PASSWORD_RESET challenge (always returns generic 200 to prevent enumeration)
 * - { action: 'confirm', token, newPassword } -> validates token & updates password in Supabase Auth
 */
export async function POST(request: NextRequest) {
  if (!(await isFeatureEnabled('auth.email_password'))) {
    return NextResponse.json({ error: 'Email & password authentication is disabled' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const action = body?.action;

    if (action === 'request') {
      const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
      if (!email) {
        return NextResponse.json({ error: 'Email is required' }, { status: 400 });
      }

      const profile = await prisma.customerProfile.findUnique({
        where: { email },
        select: { id: true, email: true, isShadow: true },
      });

      if (profile && !profile.isShadow) {
        const challenge = await createAuthChallenge({
          userId: profile.id,
          channel: 'PASSWORD_RESET',
          identifier: email,
          ttlMinutes: 30,
        });

        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
        const resetUrl = `${baseUrl}/auth?resetToken=${challenge.rawToken}`;

        try {
          const { sendEmail } = await import('@/lib/email');
          await sendEmail({
            to: profile.email,
            subject: 'Reset your TALAGO password',
            html: `<p>Reset your TALAGO password using the link below (valid for 30 minutes):</p><p><a href="${resetUrl}">Reset Password</a></p>`,
          });
        } catch (err) {
          console.warn('[password-reset] Email dispatch skipped/failed:', err);
        }
      }

      // Generic success response prevents account enumeration
      return NextResponse.json({
        sent: true,
        message: 'If an account exists for that email, a password reset link has been sent.',
      });
    }

    if (action === 'confirm') {
      const token = typeof body?.token === 'string' ? body.token.trim() : '';
      const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

      if (!token || newPassword.length < 6) {
        return NextResponse.json(
          { error: 'Valid token and password (minimum 6 characters) are required' },
          { status: 400 },
        );
      }

      const challenge = await consumeAuthChallengeByToken({
        channel: 'PASSWORD_RESET',
        rawToken: token,
      });

      if (!challenge || !challenge.userId) {
        return NextResponse.json({ error: 'Invalid or expired reset token' }, { status: 400 });
      }

      const { data: listData } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
      const sbUser = listData?.users?.find(
        (u: { id: string; email?: string }) => u.email?.toLowerCase() === challenge.identifier.toLowerCase(),
      );

      if (!sbUser) {
        return NextResponse.json({ error: 'Auth account not found' }, { status: 404 });
      }

      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(sbUser.id, {
        password: newPassword,
      });

      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 400 });
      }

      await recordAuditLog({
        actorId: challenge.userId,
        actorType: 'CUSTOMER',
        action: 'PASSWORD_RESET_COMPLETED',
        entityType: 'CustomerProfile',
        entityId: challenge.userId,
        ipAddress: getRequestIp(request),
      });

      return NextResponse.json({ reset: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('[POST /api/auth/password-reset] Error:', err);
    return NextResponse.json({ error: 'Password reset failed' }, { status: 500 });
  }
}
