import { NextRequest, NextResponse } from 'next/server';
import { ListingApprovalStatus } from '@prisma/client';
import { requirePermission } from '@/core/auth/rbac';
import { transitionExperienceApproval } from '@/domains/experiences/experienceService';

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

    const updated = await transitionExperienceApproval({
      experienceId: context.params.id,
      targetStatus,
      adminActorId: auth.userId,
      reason: body?.reason ?? null,
      requestedChanges: body?.requestedChanges ?? null,
    });

    return NextResponse.json({
      experience: {
        ...updated,
        basePriceMinor: updated.basePriceMinor.toString(),
        childPriceMinor: updated.childPriceMinor?.toString() ?? null,
        infantPriceMinor: updated.infantPriceMinor?.toString() ?? null,
        privatePriceMinor: updated.privatePriceMinor?.toString() ?? null,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Approval transition failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
