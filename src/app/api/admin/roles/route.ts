import { NextRequest, NextResponse } from 'next/server';
import { PlatformRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_ROLE_PERMISSIONS,
  grantUserRole,
  requirePermission,
} from '@/core/auth/rbac';
import { recordAuditLog, getRequestIp } from '@/core/audit/auditLog';

export const dynamic = 'force-dynamic';

const VALID_ROLES = new Set<PlatformRole>(['CUSTOMER', 'SUPPLIER', 'AFFILIATE', 'ADMIN', 'STAFF']);

export async function GET(request: NextRequest) {
  const auth = await requirePermission(request, 'users.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const overrides = await prisma.rolePermission.findMany({
    orderBy: [{ role: 'asc' }, { permission: 'asc' }],
  });

  return NextResponse.json({
    defaultPermissions: DEFAULT_ROLE_PERMISSIONS,
    overrides,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, 'users.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body?.action === 'grantRole') {
      const userId = typeof body?.userId === 'string' ? body.userId.trim() : '';
      const role = body?.role as PlatformRole;
      if (!userId || !VALID_ROLES.has(role)) {
        return NextResponse.json({ error: 'Valid userId and role are required' }, { status: 400 });
      }
      const assignment = await grantUserRole({
        userId,
        role,
        grantedBy: auth.userId,
        request,
      });
      return NextResponse.json({ assignment });
    }

    if (body?.action === 'setPermission') {
      const role = body?.role as PlatformRole;
      const permission = typeof body?.permission === 'string' ? body.permission.trim() : '';
      const isGranted = body?.isGranted;

      if (!VALID_ROLES.has(role) || !permission || typeof isGranted !== 'boolean') {
        return NextResponse.json(
          { error: 'Valid role, permission, and isGranted boolean are required' },
          { status: 400 },
        );
      }

      const record = await prisma.rolePermission.upsert({
        where: { role_permission: { role, permission } },
        create: {
          role,
          permission,
          isGranted,
          updatedBy: auth.userId ?? 'admin',
        },
        update: {
          isGranted,
          updatedBy: auth.userId ?? 'admin',
        },
      });

      await recordAuditLog({
        actorId: auth.userId,
        actorType: 'ADMIN',
        action: 'ROLE_PERMISSION_UPDATED',
        entityType: 'RolePermission',
        entityId: record.id,
        metadata: { role, permission, isGranted },
        ipAddress: getRequestIp(request),
      });

      return NextResponse.json({ permission: record });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('[POST /api/admin/roles] Error:', err);
    return NextResponse.json({ error: 'Failed to update roles/permissions' }, { status: 500 });
  }
}
