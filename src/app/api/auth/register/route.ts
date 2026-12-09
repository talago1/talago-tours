import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';
import { createSessionToken, setSessionCookie, TalagoSessionUser } from '@/server/auth';
import { adoptOwnedBookings } from '@/server/customerBookings';
import { getAuthMethodsConfig } from '@/lib/platformConfig';
import { clientKey, rateLimit, tooManyRequests } from '@/utils/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const limit = rateLimit(clientKey(request, 'auth-register'), 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return tooManyRequests(limit.retryAfterSeconds);
  }

  try {
    const authCfg = await getAuthMethodsConfig();
    if (!authCfg.emailPassword) {
      return NextResponse.json(
        { error: 'Registration is currently disabled.' },
        { status: 403 }
      );
    }

    const { email, password, name, phone } = await request.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    const hasPassword = typeof password === 'string' && password.length > 0;
    if (hasPassword && (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password))) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters and include a letter and a number' },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanName = (name && typeof name === 'string' ? name.trim() : '') || cleanEmail.split('@')[0];
    const { normalizePhoneNumber } = await import('@/utils/sanitize');
    const { phoneMatchKey } = await import('@/utils/phoneMatch');
    const cleanPhone = phone && typeof phone === 'string' && phone.trim() ? normalizePhoneNumber(phone.trim()) : null;
    const cleanPhoneNormalized = cleanPhone ? phoneMatchKey(cleanPhone) ?? null : null;

    const existingRealProfile = await prisma.customerProfile.findUnique({ where: { email: cleanEmail } });
    if (existingRealProfile && !existingRealProfile.isShadow) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in.', code: 'EMAIL_EXISTS' },
        { status: 409 }
      );
    }

    // Create user in Supabase Auth (auto-confirmed in dev when emailVerificationRequired is false)
    const internalPassword = hasPassword ? password : crypto.randomBytes(24).toString('hex');
    const { error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password: internalPassword,
      email_confirm: !authCfg.emailVerificationRequired,
      user_metadata: {
        name: cleanName,
        full_name: cleanName,
        phone: cleanPhone,
      },
    });

    if (createError && createError.message.toLowerCase().includes('already')) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in.', code: 'EMAIL_EXISTS' },
        { status: 409 }
      );
    }
    if (createError) {
      return NextResponse.json(
        { error: createError.message },
        { status: 400 }
      );
    }

    // Upsert CustomerProfile in database (preserve existing custom name/phone if already set)
    const existingProfile = await prisma.customerProfile.findUnique({ where: { email: cleanEmail } });
    const profile = existingProfile
      ? await prisma.customerProfile.update({
          where: { id: existingProfile.id },
          data: {
            ...(!existingProfile.name || existingProfile.name === 'User' ? { name: cleanName } : {}),
            ...(!existingProfile.phone && cleanPhone
              ? { phone: cleanPhone, phoneNormalized: cleanPhoneNormalized ?? undefined }
              : {}),
            isShadow: false,
          },
        })
      : await prisma.customerProfile.create({
          data: {
            email: cleanEmail,
            name: cleanName,
            phone: cleanPhone,
            phoneNormalized: cleanPhoneNormalized,
            isShadow: false,
          },
        });

    // Adopt any bookings matching this customer's email or phone
    adoptOwnedBookings({
      profileId: profile.id,
      emails: [cleanEmail],
      phones: cleanPhone ? [cleanPhone] : [],
    }).catch(() => {});

    const sessionUser: TalagoSessionUser = {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      role: 'CUSTOMER',
      authProvider: 'email',
    };

    const sessionToken = await createSessionToken(sessionUser);

    const response = NextResponse.json({
      success: true,
      user: sessionUser,
    });

    setSessionCookie(response, sessionToken);
    return response;
  } catch (error: any) {
    console.error('[POST /api/auth/register] Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Registration failed. Please try again.' },
      { status: 500 }
    );
  }
}
