import { NextRequest, NextResponse } from 'next/server';
import { ListingApprovalStatus } from '@prisma/client';
import { requirePermission } from '@/core/auth/rbac';
import { transitionStayApproval } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  context: { params: { id: string } },
) {
  const auth = await requirePermission(request, 'listings.review');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const targetStatus = body?.targetStatus as ListingApprovalStatus;
    if (!targetStatus) {
      return NextResponse.json({ error: 'targetStatus is required' }, { status: 400 });
    }

    const stay = await transitionStayApproval({
      stayId: context.params.id,
      targetStatus,
      adminActorId: auth.userId,
      reason: body?.reason ?? null,
      requestedChanges: body?.requestedChanges ?? null,
    });

    return NextResponse.json({ stay });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Stay approval transition failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
