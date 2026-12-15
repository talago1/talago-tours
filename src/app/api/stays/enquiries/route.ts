import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/core/auth/rbac';
import { createPropertyEnquiry } from '@/domains/stays/bookingService';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthContext(request);
    const body = await request.json();

    if (!body?.stayId) {
      return NextResponse.json({ error: 'stayId is required' }, { status: 400 });
    }

    const enquiry = await createPropertyEnquiry({
      stayId: String(body.stayId),
      customerName: String(body.customerName || ''),
      customerPhone: String(body.customerPhone || ''),
      customerEmail: body.customerEmail ? String(body.customerEmail) : null,
      message: String(body.message || ''),
      requestViewing: Boolean(body.requestViewing),
      preferredViewingDate: body.preferredViewingDate
        ? String(body.preferredViewingDate)
        : null,
      authenticatedCustomerId: auth.userId,
    });

    return NextResponse.json({ enquiry }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to submit enquiry';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
