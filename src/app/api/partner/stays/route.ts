import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { StayPropertyType, StayPurpose } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createStayProperty, isStaysModuleEnabled } from '@/domains/stays/stayService';
import { parseMoneyToMinor } from '@/core/money/money';
import { clientKey, rateLimit, tooManyRequests } from '@/utils/rateLimit';

export const dynamic = 'force-dynamic';

const PARTNER_STAYS_COOKIE = 'talago_partner_stays';

function tokenHash(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function GET(request: NextRequest) {
  if (!(await isStaysModuleEnabled())) {
    return NextResponse.json({ stays: [], enabled: false });
  }
  const cookieToken = request.cookies.get(PARTNER_STAYS_COOKIE)?.value;
  if (!cookieToken) {
    return NextResponse.json({ stays: [], enabled: true });
  }

  const hash = tokenHash(cookieToken);
  const all = await prisma.stayProperty.findMany({
    where: { archivedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      translations: { where: { locale: 'en' }, take: 1 },
      destination: { select: { name: true } },
    },
  });

  const mine = all.filter((s) => (s.purposeSpecs as any)?.partnerTokenHash === hash);
  return NextResponse.json({
    enabled: true,
    stays: mine.map((s) => ({
      id: s.id,
      slug: s.slug,
      title: s.translations[0]?.title || s.slug,
      purpose: s.purpose,
      propertyType: s.propertyType,
      destination: s.destination?.name || s.city || 'Egypt',
      status: s.status,
      createdAt: s.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  if (!(await isStaysModuleEnabled())) {
    return NextResponse.json({ error: 'Stays module is currently disabled' }, { status: 403 });
  }

  const rl = rateLimit(clientKey(request, 'partner-stay-submission'), 8, 10 * 60 * 1000);
  if (!rl.allowed) return tooManyRequests(rl.retryAfterSeconds);

  try {
    const body = await request.json();
    const title = String(body?.title || '').trim();
    const description = String(body?.description || '').trim();
    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description are required' }, { status: 400 });
    }

    const existingCookie = request.cookies.get(PARTNER_STAYS_COOKIE)?.value;
    const rawToken = existingCookie || crypto.randomBytes(24).toString('hex');
    const hash = tokenHash(rawToken);

    const currency = String(body?.currency || 'USD').toUpperCase();
    const purpose = (body?.purpose || 'SHORT_TERM_STAY') as StayPurpose;
    const propertyType = (body?.propertyType || 'APARTMENT') as StayPropertyType;
    const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'partner-stay';
    const slug = `${slugBase}-${Date.now().toString(36)}`;

    // Enforce DRAFT status so Admin must review and publish
    const stay = await createStayProperty({
      slug,
      purpose,
      propertyType,
      destinationId: body?.destinationId || null,
      countryCode: String(body?.countryCode || 'EG').toUpperCase(),
      city: body?.city ? String(body.city) : null,
      bedrooms: Number(body?.bedrooms || 1),
      bathrooms: Number(body?.bathrooms || 1),
      beds: Number(body?.beds || 1),
      maxGuests: Number(body?.maxGuests || 2),
      currency,
      nightlyPriceMinor: purpose === 'SHORT_TERM_STAY' && body?.price ? parseMoneyToMinor(body.price, currency) : null,
      monthlyPriceMinor: purpose === 'LONG_TERM_RENTAL' && body?.price ? parseMoneyToMinor(body.price, currency) : null,
      salePriceMinor: purpose === 'PROPERTY_FOR_SALE' && body?.price ? parseMoneyToMinor(body.price, currency) : null,
      amenities: Array.isArray(body?.amenities) ? body.amenities : [],
      purposeSpecs: { partnerTokenHash: hash, submittedVia: 'PARTNER_PORTAL' },
      status: 'DRAFT',
      translations: {
        en: {
          title,
          summary: String(body?.summary || ''),
          description,
        },
      },
    });

    const response = NextResponse.json({ stay }, { status: 201 });
    if (!existingCookie) {
      response.cookies.set(PARTNER_STAYS_COOKIE, rawToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/partner',
        maxAge: 60 * 60 * 24 * 180,
      });
    }
    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to submit stay';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
