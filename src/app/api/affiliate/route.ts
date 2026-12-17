import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { parseSettingValue, serializeSettingValue } from '@/lib/systemSettings';
import { isAdminRequest } from '@/utils/adminAuth';
import { clientKey, rateLimit, tooManyRequests } from '@/utils/rateLimit';

export const dynamic = 'force-dynamic';

const AFFILIATES_KEY = 'affiliate_profiles';
const PAYOUTS_KEY = 'affiliate_payouts';
const AFFILIATE_COOKIE = 'talago_affiliate_token';

export interface AffiliateProfile {
  id: string;
  code: string;
  name: string;
  email: string;
  channel: string;
  commissionRatePct: number;
  clicks: number;
  conversions: number;
  earningsMinor: number;
  status: 'ACTIVE' | 'PAUSED';
  tokenHash: string;
  createdAt: string;
}

export interface AffiliatePayoutRequest {
  id: string;
  affiliateId: string;
  code: string;
  amountMinor: number;
  method: string;
  destination: string;
  status: 'PENDING' | 'PAID' | 'REJECTED';
  createdAt: string;
}

function hashToken(t: string) {
  return crypto.createHash('sha256').update(t).digest('hex');
}

async function isAffiliatesEnabled(): Promise<boolean> {
  try {
    const setting = await prisma.systemSetting.findUnique({ where: { key: 'modules' } });
    if (!setting) return false;
    const parsed = parseSettingValue<Record<string, unknown>>(setting.value, {});
    return parsed.affiliates === true;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const [enabled, admin] = await Promise.all([
    isAffiliatesEnabled(),
    Promise.resolve(isAdminRequest(request)),
  ]);

  if (!enabled && !admin) {
    return NextResponse.json({ enabled: false, profile: null, payouts: [] });
  }

  const token = request.cookies.get(AFFILIATE_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ enabled: true, profile: null, payouts: [] });
  }

  const hash = hashToken(token);
  const [profilesRow, payoutsRow] = await Promise.all([
    prisma.systemSetting.findUnique({ where: { key: AFFILIATES_KEY } }),
    prisma.systemSetting.findUnique({ where: { key: PAYOUTS_KEY } }),
  ]);

  const profiles = profilesRow ? parseSettingValue<AffiliateProfile[]>(profilesRow.value, []) : [];
  const payouts = payoutsRow ? parseSettingValue<AffiliatePayoutRequest[]>(payoutsRow.value, []) : [];
  const mine = profiles.find((p) => p.tokenHash === hash) || null;

  return NextResponse.json({
    enabled: true,
    profile: mine ? { ...mine, tokenHash: undefined } : null,
    payouts: mine ? payouts.filter((p) => p.affiliateId === mine.id) : [],
  });
}

export async function POST(request: NextRequest) {
  const enabled = await isAffiliatesEnabled();
  if (!enabled && !isAdminRequest(request)) {
    return NextResponse.json({ error: 'Affiliate program is currently disabled' }, { status: 403 });
  }

  const rl = rateLimit(clientKey(request, 'affiliate-post'), 10, 10 * 60 * 1000);
  if (!rl.allowed) return tooManyRequests(rl.retryAfterSeconds);

  try {
    const body = await request.json();

    if (body.action === 'payout') {
      const token = request.cookies.get(AFFILIATE_COOKIE)?.value;
      if (!token) return NextResponse.json({ error: 'Not registered as affiliate' }, { status: 401 });
      const hash = hashToken(token);

      const [profilesRow, payoutsRow] = await Promise.all([
        prisma.systemSetting.findUnique({ where: { key: AFFILIATES_KEY } }),
        prisma.systemSetting.findUnique({ where: { key: PAYOUTS_KEY } }),
      ]);
      const profiles = profilesRow ? parseSettingValue<AffiliateProfile[]>(profilesRow.value, []) : [];
      const mine = profiles.find((p) => p.tokenHash === hash);
      if (!mine) return NextResponse.json({ error: 'Affiliate profile not found' }, { status: 404 });

      const amountMinor = Math.max(0, Math.trunc(Number(body.amountUsd || 0) * 100));
      if (amountMinor <= 0 || amountMinor > mine.earningsMinor) {
        return NextResponse.json({ error: 'Invalid payout amount or insufficient balance' }, { status: 400 });
      }

      const payouts = payoutsRow ? parseSettingValue<AffiliatePayoutRequest[]>(payoutsRow.value, []) : [];
      const reqItem: AffiliatePayoutRequest = {
        id: crypto.randomUUID(),
        affiliateId: mine.id,
        code: mine.code,
        amountMinor,
        method: String(body.method || 'BANK_TRANSFER'),
        destination: String(body.destination || ''),
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };
      payouts.unshift(reqItem);

      await prisma.systemSetting.upsert({
        where: { key: PAYOUTS_KEY },
        create: { key: PAYOUTS_KEY, value: serializeSettingValue(payouts) },
        update: { value: serializeSettingValue(payouts) },
      });
      return NextResponse.json({ payout: reqItem }, { status: 201 });
    }

    // Register Affiliate
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const channel = String(body.channel || 'Website / Social').trim();
    if (!name || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid name and email are required' }, { status: 400 });
    }

    const profilesRow = await prisma.systemSetting.findUnique({ where: { key: AFFILIATES_KEY } });
    const profiles = profilesRow ? parseSettingValue<AffiliateProfile[]>(profilesRow.value, []) : [];
    const rawToken = crypto.randomBytes(24).toString('hex');
    const codeBase = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) || 'TALAGO';
    const code = `${codeBase}${Math.floor(100 + Math.random() * 900)}`;

    const created: AffiliateProfile = {
      id: crypto.randomUUID(),
      code,
      name,
      email,
      channel,
      commissionRatePct: 10,
      clicks: 0,
      conversions: 0,
      earningsMinor: 0,
      status: 'ACTIVE',
      tokenHash: hashToken(rawToken),
      createdAt: new Date().toISOString(),
    };

    profiles.unshift(created);
    await prisma.systemSetting.upsert({
      where: { key: AFFILIATES_KEY },
      create: { key: AFFILIATES_KEY, value: serializeSettingValue(profiles) },
      update: { value: serializeSettingValue(profiles) },
    });

    const response = NextResponse.json({ profile: { ...created, tokenHash: undefined } }, { status: 201 });
    response.cookies.set(AFFILIATE_COOKIE, rawToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 180,
    });
    return response;
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Request failed' }, { status: 400 });
  }
}
