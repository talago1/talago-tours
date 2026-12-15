import { NextRequest, NextResponse } from 'next/server';
import { PartnerApplicationStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { grantUserRole, requirePermission } from '@/core/auth/rbac';
import { recordAuditLog, getRequestIp } from '@/core/audit/auditLog';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requirePermission(request, 'users.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [suppliers, affiliates] = await Promise.all([
    prisma.supplierProfile.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
    prisma.affiliateProfile.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
  ]);

  return NextResponse.json({ suppliers, affiliates });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, 'users.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const type = body?.type; // 'SUPPLIER' | 'AFFILIATE'
    const id = String(body?.id || '');
    const status = body?.status as PartnerApplicationStatus;

    if (!id || !status) {
      return NextResponse.json({ error: 'type, id, and status are required' }, { status: 400 });
    }

    if (type === 'SUPPLIER') {
      const updated = await prisma.supplierProfile.update({
        where: { id },
        data: {
          status,
          verifiedAt: status === 'APPROVED' ? new Date() : undefined,
        },
      });
      if (status === 'APPROVED') {
        await grantUserRole({
          userId: updated.userId,
          role: 'SUPPLIER',
          grantedBy: auth.userId,
          request,
        });
      }
      await recordAuditLog({
        actorId: auth.userId,
        actorType: 'ADMIN',
        action: `SUPPLIER_${status}`,
        entityType: 'SupplierProfile',
        entityId: updated.id,
        ipAddress: getRequestIp(request),
      });
      return NextResponse.json({ supplier: updated });
    }

    if (type === 'AFFILIATE') {
      const updated = await prisma.affiliateProfile.update({
        where: { id },
        data: {
          status,
          verifiedAt: status === 'APPROVED' ? new Date() : undefined,
        },
      });
      if (status === 'APPROVED') {
        await grantUserRole({
          userId: updated.userId,
          role: 'AFFILIATE',
          grantedBy: auth.userId,
          request,
        });
      }
      await recordAuditLog({
        actorId: auth.userId,
        actorType: 'ADMIN',
        action: `AFFILIATE_${status}`,
        entityType: 'AffiliateProfile',
        entityId: updated.id,
        ipAddress: getRequestIp(request),
      });
      return NextResponse.json({ affiliate: updated });
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Partner update failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
