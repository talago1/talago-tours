import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';
import { DEFAULT_SETTINGS, parseSettingValue } from '@/lib/systemSettings';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.supplierProfile.findUnique({
      where: { userId: session.id },
      include: {
        tours: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            slug: true,
            vertical: true,
            status: true,
            basePriceMinor: true,
            adultPriceMinor: true,
            currency: true,
            ratingAverage: true,
            ratingCount: true,
            translations: true,
            destination: { select: { name: true } },
          },
        },
        payouts: {
          orderBy: { createdAt: 'desc' },
          take: 25,
        },
      },
    });

    if (!profile) {
      return NextResponse.json({ profile: null, bookings: [], summary: null });
    }

    const tourIds = profile.tours.map((t) => t.id);
    const bookings = tourIds.length > 0
      ? await prisma.booking.findMany({
          where: { tourId: { in: tourIds } },
          orderBy: { createdAt: 'desc' },
          take: 50,
          select: {
            id: true,
            bookingReference: true,
            tourTitleSnapshot: true,
            customerName: true,
            travelDate: true,
            guestCount: true,
            totalMinor: true,
            platformFeeMinor: true,
            supplierNetMinor: true,
            status: true,
            isCheckedIn: true,
          },
        })
      : [];

    const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED');
    const grossRevenueUSD = confirmedBookings.reduce((sum, b) => sum + b.totalMinor / 100, 0);
    const defaultFeePct = profile.commissionRate ?? DEFAULT_SETTINGS.modules.defaultPlatformFeePercent ?? 15;
    const netEarningsUSD = confirmedBookings.reduce(
      (sum, b) => sum + (b.supplierNetMinor > 0 ? b.supplierNetMinor / 100 : (b.totalMinor / 100) * (1 - defaultFeePct / 100)),
      0
    );
    const totalPaidOrRequestedUSD = profile.payouts
      .filter((p) => p.status !== 'REJECTED')
      .reduce((sum, p) => sum + p.amountMinor / 100, 0);

    return NextResponse.json({
      profile: {
        ...profile,
        tours: profile.tours.map((t) => ({
          ...t,
          basePriceUSD: t.basePriceMinor / 100,
          adultPrice: t.adultPriceMinor / 100,
        })),
      },
      bookings: bookings.map((b) => ({
        ...b,
        totalPriceUSD: b.totalMinor / 100,
        platformFeeUSD: b.platformFeeMinor / 100,
        supplierNetUSD: b.supplierNetMinor / 100,
      })),
      summary: {
        totalListings: profile.tours.length,
        totalBookings: bookings.length,
        grossRevenueUSD: Math.round(grossRevenueUSD * 100) / 100,
        netEarningsUSD: Math.round(netEarningsUSD * 100) / 100,
        availablePayoutUSD: Math.max(0, Math.round((netEarningsUSD - totalPaidOrRequestedUSD) * 100) / 100),
        platformFeePercent: defaultFeePct,
      },
    });
  } catch (err) {
    console.error('[GET /api/supplier/profile] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const companyName = String(body.companyName || '').trim();
    const businessType = String(body.businessType || 'TOUR_OPERATOR').trim();
    const countryCode = String(body.countryCode || 'EG').trim().toUpperCase().slice(0, 4);
    const city = body.city ? String(body.city).trim() : null;
    const contactEmail = String(body.contactEmail || session.email || '').trim();
    const contactPhone = body.contactPhone ? String(body.contactPhone).trim() : null;
    const website = body.website ? String(body.website).trim() : null;
    const payoutMethod = body.payoutMethod ? String(body.payoutMethod).trim() : 'BANK_TRANSFER';
    const bio = body.bio ? String(body.bio).trim() : null;

    if (!companyName || !contactEmail) {
      return NextResponse.json({ error: 'Company name and contact email are required' }, { status: 400 });
    }

    const modulesSetting = await prisma.systemSetting.findUnique({ where: { key: 'modules' } });
    const modules = modulesSetting?.value
      ? parseSettingValue(modulesSetting.value, DEFAULT_SETTINGS.modules)
      : DEFAULT_SETTINGS.modules;
    const initialStatus = modules.requireSupplierApproval === false ? 'VERIFIED' : 'PENDING';

    const existing = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });

    const profile = existing
      ? await prisma.supplierProfile.update({
          where: { userId: session.id },
          data: { companyName, businessType, countryCode, city, contactEmail, contactPhone, website, payoutMethod, bio },
        })
      : await prisma.supplierProfile.create({
          data: {
            userId: session.id,
            companyName,
            businessType,
            countryCode,
            city,
            contactEmail,
            contactPhone,
            website,
            payoutMethod,
            bio,
            verificationStatus: initialStatus,
          },
        });

    return NextResponse.json({ profile });
  } catch (err) {
    console.error('[POST /api/supplier/profile] Error:', err);
    return NextResponse.json({ error: 'Failed to save supplier profile' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.supplierProfile.findUnique({ where: { userId: session.id } });
    if (!profile) {
      return NextResponse.json({ error: 'Supplier profile not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const amountUSD = Number(body.amountUSD || 0);
    if (!isFinite(amountUSD) || amountUSD <= 0) {
      return NextResponse.json({ error: 'Invalid payout amount' }, { status: 400 });
    }

    const payout = await prisma.payoutRequest.create({
      data: {
        recipientType: 'SUPPLIER',
        supplierId: profile.id,
        amountMinor: Math.round(amountUSD * 100),
        method: profile.payoutMethod || 'BANK_TRANSFER',
        notes: body.notes ? String(body.notes).trim() : null,
      },
    });

    return NextResponse.json({ payout });
  } catch (err) {
    console.error('[PATCH /api/supplier/profile] Error:', err);
    return NextResponse.json({ error: 'Failed to request payout' }, { status: 500 });
  }
}
