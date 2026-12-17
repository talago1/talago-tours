import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/server/auth';
import { createStayBooking, getStayBookingByToken } from '@/domains/stays/bookingService';
import { splitStayPaymentAmounts } from '@/domains/stays/pricing';
import { initiatePaymobSession } from '@/utils/paymob';
import { recordAffiliateConversion } from '@/domains/affiliates/attribution';
import { prisma } from '@/lib/prisma';
import { parseSettingValue } from '@/lib/systemSettings';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')?.trim();
  if (!token) return NextResponse.json({ error: 'Booking access token is required' }, { status: 400 });
  const booking = await getStayBookingByToken(token);
  if (!booking) return NextResponse.json({ error: 'Stay booking not found' }, { status: 404 });
  return NextResponse.json({ booking });
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    const body = await request.json();

    if (!body?.stayId || !body?.unitId || !body?.checkInDate || !body?.checkOutDate) {
      return NextResponse.json({ error: 'stayId, unitId, checkInDate, and checkOutDate are required' }, { status: 400 });
    }

    const paymentMethod = (body.paymentMethod || 'PAY_ON_ARRIVAL') as
      | 'PAY_ON_ARRIVAL'
      | 'FULL_ONLINE'
      | 'DEPOSIT_ONLINE';

    const booking = await createStayBooking({
      stayId: String(body.stayId),
      unitId: String(body.unitId),
      checkInDate: String(body.checkInDate),
      checkOutDate: String(body.checkOutDate),
      guestsCount: Number(body.guestsCount || 1),
      unitsCount: Number(body.unitsCount || 1),
      customerName: String(body.customerName || ''),
      customerPhone: String(body.customerPhone || ''),
      customerEmail: body.customerEmail ? String(body.customerEmail) : null,
      policyAccepted: Boolean(body.policyAccepted),
      paymentMethod,
      idempotencyKey: body.idempotencyKey ? String(body.idempotencyKey) : null,
      authenticatedCustomerId: session?.id ?? null,
    });

    let paymentUrl: string | null = null;
    if (paymentMethod === 'FULL_ONLINE' || paymentMethod === 'DEPOSIT_ONLINE') {
      try {
        const sysSetting = await prisma.systemSetting.findUnique({ where: { key: 'system' } });
        const sys = sysSetting ? parseSettingValue<{ paymentGateways?: { paymob?: boolean } }>(sysSetting.value, {}) : {};
        const paymobEnabled = sys?.paymentGateways?.paymob !== false;

        if (paymobEnabled && process.env.PAYMOB_API_KEY && process.env.PAYMOB_INTEGRATION_ID) {
          const totalMinor = BigInt(booking.totalAmountMinor || '0');
          const split = splitStayPaymentAmounts(totalMinor, paymentMethod, 25);
          const chargeMinor = split.paidOnlineMinor > BigInt(0) ? split.paidOnlineMinor : totalMinor;
          const parts = String(body.customerName || 'Guest').trim().split(/\s+/);
          paymentUrl = await initiatePaymobSession({
            amountCents: Number(chargeMinor),
            merchantOrderId: booking.bookingReference,
            billingData: {
              email: body.customerEmail ? String(body.customerEmail) : 'guest@talago.com',
              firstName: parts[0] || 'Guest',
              lastName: parts.slice(1).join(' ') || 'Traveler',
              phoneNumber: String(body.customerPhone || '+201000000000'),
            },
          });
        }
      } catch (payErr) {
        console.warn('[stays/bookings] Paymob initiation skipped/failed, returning voucher:', payErr);
      }
    }

    const refCode = request.cookies.get('talago_ref')?.value;
    if (refCode) {
      await recordAffiliateConversion({
        refCode,
        bookingReference: booking.bookingReference,
        amountMinor: BigInt(booking.totalAmountMinor || '0'),
        customerEmail: body.customerEmail ? String(body.customerEmail) : null,
      });
    }

    return NextResponse.json({ booking, paymentUrl }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create stay booking';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
