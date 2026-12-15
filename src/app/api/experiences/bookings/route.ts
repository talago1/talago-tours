import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/core/auth/rbac';
import {
  createExperienceBooking,
  getExperienceBookingByToken,
} from '@/domains/experiences/bookingService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')?.trim();
  if (!token) {
    return NextResponse.json({ error: 'Booking access token is required' }, { status: 400 });
  }

  const booking = await getExperienceBookingByToken(token);
  if (!booking) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }

  return NextResponse.json({ booking });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthContext(request);
    const body = await request.json();

    if (!body?.experienceId || !body?.travelDate) {
      return NextResponse.json(
        { error: 'experienceId and travelDate are required' },
        { status: 400 },
      );
    }

    const booking = await createExperienceBooking({
      experienceId: String(body.experienceId),
      travelDate: String(body.travelDate),
      timeSlot: String(body.timeSlot || '09:00'),
      adultsCount: Number(body.adultsCount || 1),
      childrenCount: Number(body.childrenCount || 0),
      infantsCount: Number(body.infantsCount || 0),
      selectedExtraIds: Array.isArray(body.selectedExtraIds) ? body.selectedExtraIds : [],
      customerName: String(body.customerName || ''),
      customerPhone: String(body.customerPhone || ''),
      customerEmail: body.customerEmail ? String(body.customerEmail) : null,
      pickupLocation: body.pickupLocation ? String(body.pickupLocation) : null,
      specialRequests: body.specialRequests ? String(body.specialRequests) : null,
      paymentMethod: body.paymentMethod,
      idempotencyKey: body.idempotencyKey ? String(body.idempotencyKey) : null,
      authenticatedCustomerId: auth.userId,
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create experience booking';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
