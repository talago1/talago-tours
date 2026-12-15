import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { requireAuth } from '@/core/auth/rbac';
import { submitExperienceForApproval } from '@/domains/experiences/experienceService';
import { submitStayForApproval } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  context: { params: { id: string } },
) {
  if (!(await isFeatureEnabled('portal.supplier'))) {
    return NextResponse.json({ error: 'Supplier portal is currently disabled' }, { status: 403 });
  }

  const auth = await requireAuth(request);
  if (!auth || !auth.userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const supplier = await prisma.supplierProfile.findUnique({
    where: { userId: auth.userId },
    select: { id: true, status: true },
  });

  if (!supplier || supplier.status !== 'APPROVED') {
    return NextResponse.json({ error: 'Approved supplier profile required' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const domain = body?.domain;

    if (domain === 'EXPERIENCE') {
      const updated = await submitExperienceForApproval({
        experienceId: context.params.id,
        supplierId: supplier.id,
        actorId: auth.userId,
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
    }

    if (domain === 'STAY') {
      const updated = await submitStayForApproval({
        stayId: context.params.id,
        supplierId: supplier.id,
        actorId: auth.userId,
      });
      return NextResponse.json({ stay: updated });
    }

    return NextResponse.json({ error: 'domain must be EXPERIENCE or STAY' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Submit failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
