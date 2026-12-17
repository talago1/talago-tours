import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest } from '@/server/auth';
import { exactPhoneVariants } from '@/utils/phoneMatch';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const profile = await prisma.customerProfile.findUnique({
    where: { id: session.id },
    select: { id: true, email: true, phone: true },
  });

  if (!profile) {
    return NextResponse.json({ stayBookings: [], enquiries: [] });
  }

  const phoneKeys = profile.phone ? exactPhoneVariants(profile.phone) : [];
  const orConds: any[] = [{ customerId: profile.id }];
  if (profile.email) orConds.push({ customerEmail: profile.email });
  if (phoneKeys.length > 0) orConds.push({ customerPhone: { in: phoneKeys } });

  const [stayBookings, enquiries] = await Promise.all([
    prisma.stayBooking.findMany({
      where: { OR: orConds },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: {
        stay: {
          select: {
            slug: true,
            propertyType: true,
            coverImage: true,
            city: true,
            countryCode: true,
            translations: { where: { locale: 'en' }, take: 1, select: { title: true } },
          },
        },
        unit: { select: { name: true } },
      },
    }),
    prisma.propertyEnquiry.findMany({
      where: { OR: orConds },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        stay: {
          select: {
            slug: true,
            propertyType: true,
            city: true,
            countryCode: true,
            translations: { where: { locale: 'en' }, take: 1, select: { title: true } },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({
    stayBookings: stayBookings.map((b) => ({
      id: b.id,
      bookingReference: b.bookingReference,
      accessToken: b.accessToken,
      status: b.status,
      paymentMethod: b.paymentMethod,
      paymentStatus: b.paidAmountMinor > BigInt(0) ? 'PAID' : 'UNPAID',
      checkInDate: b.checkInDate.toISOString(),
      checkOutDate: b.checkOutDate.toISOString(),
      nightsCount: b.nights,
      guestsCount: b.guestsCount,
      currency: b.currency,
      totalAmountMinor: b.totalAmountMinor.toString(),
      stayTitle: b.stay.translations[0]?.title || b.stay.slug,
      staySlug: b.stay.slug,
      city: b.stay.city,
      countryCode: b.stay.countryCode,
      unitName: b.unit.name,
      createdAt: b.createdAt.toISOString(),
    })),
    enquiries: enquiries.map((e) => ({
      id: e.id,
      enquiryReference: e.enquiryReference,
      status: e.status,
      requestViewing: e.requestViewing,
      preferredViewingDate: e.preferredViewingDate?.toISOString() ?? null,
      message: e.message,
      stayTitle: e.stay.translations[0]?.title || e.stay.slug,
      staySlug: e.stay.slug,
      createdAt: e.createdAt.toISOString(),
    })),
  });
}
