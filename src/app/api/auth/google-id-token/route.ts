import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { prisma } from '@/lib/prisma';
import { createSessionToken, setSessionCookie, TalagoSessionUser } from '@/server/auth';
import { adoptOwnedBookings } from '@/server/customerBookings';
import { getAuthMethodsConfig } from '@/lib/platformConfig';
import { clientKey, rateLimit, tooManyRequests } from '@/utils/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const limit = rateLimit(clientKey(request, 'auth-google-id-token'), 15, 10 * 60 * 1000);
  if (!limit.allowed) return tooManyRequests(limit.retryAfterSeconds);

  try {
    const authCfg = await getAuthMethodsConfig();
    if (!authCfg.google) {
      return NextResponse.json({ error: 'Google sign-in is disabled by administrator' }, { status: 403 });
    }

    const { credential } = await request.json().catch(() => ({}));
    if (!credential || typeof credential !== 'string') {
      return NextResponse.json({ error: 'Missing Google credential token' }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: 'Auth service misconfigured' }, { status: 500 });
    }

    const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await supabaseAnon.auth.signInWithIdToken({
      provider: 'google',
      token: credential,
    });

    if (error || !data.user?.email) {
      return NextResponse.json(
        { error: error?.message || 'Google sign-in failed' },
        { status: 401 }
      );
    }

    const sbUser = data.user;
    const cleanEmail = sbUser.email!.toLowerCase().trim();
    const displayName =
      sbUser.user_metadata?.full_name ||
      sbUser.user_metadata?.name ||
      cleanEmail.split('@')[0];

    const existing = await prisma.customerProfile.findUnique({ where: { email: cleanEmail } });
    const shouldSetName =
      !existing?.name || existing.name === 'User' || existing.name.startsWith('Traveler #');

    const profile = existing
      ? await prisma.customerProfile.update({
          where: { id: existing.id },
          data: {
            ...(shouldSetName ? { name: displayName } : {}),
            isShadow: false,
          },
        })
      : await prisma.customerProfile.create({
          data: {
            email: cleanEmail,
            name: displayName,
            isShadow: false,
          },
        });

    adoptOwnedBookings({
      profileId: profile.id,
      emails: [cleanEmail],
      phones: profile.phone ? [profile.phone] : [],
    }).catch(() => {});

    const sessionUser: TalagoSessionUser = {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      role: 'CUSTOMER',
      authProvider: 'google',
    };

    const sessionToken = await createSessionToken(sessionUser);
    const response = NextResponse.json({ success: true, user: sessionUser });
    setSessionCookie(response, sessionToken);
    return response;
  } catch (err) {
    console.error('[auth/google-id-token] Error:', err);
    return NextResponse.json({ error: 'Google sign-in failed' }, { status: 500 });
  }
}
