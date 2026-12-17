import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminRequest } from '@/utils/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [stayBookings, enquiries] = await Promise.all([
    prisma.stayBooking.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        stay: {
          select: {
            slug: true,
            propertyType: true,
            translations: { where: { locale: 'en' }, take: 1, select: { title: true } },
          },
        },
        unit: { select: { name: true } },
      },
    }),
    prisma.propertyEnquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        stay: {
          select: {
            slug: true,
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
      customerName: b.customerName,
      customerPhone: b.customerPhone,
      customerEmail: b.customerEmail,
      checkInDate: b.checkInDate.toISOString(),
      checkOutDate: b.checkOutDate.toISOString(),
      nightsCount: b.nights,
      guestsCount: b.guestsCount,
      currency: b.currency,
      totalAmountMinor: b.totalAmountMinor.toString(),
      stayTitle: b.stay.translations[0]?.title || b.stay.slug,
      unitName: b.unit.name,
      createdAt: b.createdAt.toISOString(),
    })),
    enquiries: enquiries.map((e) => ({
      id: e.id,
      enquiryReference: e.enquiryReference,
      status: e.status,
      customerName: e.customerName,
      customerPhone: e.customerPhone,
      customerEmail: e.customerEmail,
      message: e.message,
      requestViewing: e.requestViewing,
      preferredViewingDate: e.preferredViewingDate?.toISOString() ?? null,
      stayTitle: e.stay.translations[0]?.title || e.stay.slug,
      createdAt: e.createdAt.toISOString(),
    })),
  });
}

export async function PATCH(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (body.kind === 'enquiry') {
      const updated = await prisma.propertyEnquiry.update({
        where: { id: String(body.id) },
        data: { status: body.status as any },
      });
      return NextResponse.json({ enquiry: updated });
    }

    const updated = await prisma.stayBooking.update({
      where: { id: String(body.id) },
      data: {
        status: body.status,
      },
    });

    return NextResponse.json({
      booking: {
        ...updated,
        totalAmountMinor: updated.totalAmountMinor.toString(),
        paidAmountMinor: updated.paidAmountMinor.toString(),
        remainingBalanceMinor: updated.remainingBalanceMinor.toString(),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Update failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
