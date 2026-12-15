import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/core/auth/rbac';
import { createStayBooking, getStayBookingByToken } from '@/domains/stays/bookingService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')?.trim();
  if (!token) {
    return NextResponse.json({ error: 'Booking access token is required' }, { status: 400 });
  }

  const booking = await getStayBookingByToken(token);
  if (!booking) {
    return NextResponse.json({ error: 'Stay booking not found' }, { status: 404 });
  }

  return NextResponse.json({ booking });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthContext(request);
    const body = await request.json();

    if (!body?.stayId || !body?.unitId || !body?.checkInDate || !body?.checkOutDate) {
      return NextResponse.json(
        { error: 'stayId, unitId, checkInDate, and checkOutDate are required' },
        { status: 400 },
      );
    }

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
      specialRequests: body.specialRequests ? String(body.specialRequests) : null,
      paymentMethod: body.paymentMethod,
      idempotencyKey: body.idempotencyKey ? String(body.idempotencyKey) : null,
      authenticatedCustomerId: auth.userId,
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create stay booking';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
