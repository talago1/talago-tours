import { NextRequest, NextResponse } from 'next/server';
import { getAllFeatureFlags, setFeatureFlag } from '@/core/flags/featureFlags';
import { requirePermission } from '@/core/auth/rbac';
import { getRequestIp } from '@/core/audit/auditLog';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requirePermission(request, 'settings.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const flags = await getAllFeatureFlags();
  return NextResponse.json({ flags });
}

export async function PUT(request: NextRequest) {
  const auth = await requirePermission(request, 'settings.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const key = typeof body?.key === 'string' ? body.key.trim() : '';
    const enabled = body?.enabled;

    if (!key || typeof enabled !== 'boolean') {
      return NextResponse.json(
        { error: 'key (string) and enabled (boolean) are required' },
        { status: 400 },
      );
    }

    const updated = await setFeatureFlag({
      key,
      enabled,
      scope: body?.scope,
      description: body?.description,
      actorId: auth.userId,
      ipAddress: getRequestIp(request),
    });

    return NextResponse.json({ flag: updated });
  } catch (err) {
    console.error('[PUT /api/admin/feature-flags] Error:', err);
    return NextResponse.json({ error: 'Failed to update feature flag' }, { status: 500 });
  }
}
