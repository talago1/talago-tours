import type { NextRequest } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

if (typeof window !== 'undefined') {
  throw new Error('Security Violation: core/audit cannot be imported into client bundle.');
}

export type AuditActorType = 'ADMIN' | 'STAFF' | 'SUPPLIER' | 'AFFILIATE' | 'CUSTOMER' | 'SYSTEM';

export function getRequestIp(request?: NextRequest | null): string | null {
  if (!request) return null;
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || null;
  return request.headers.get('x-real-ip') || null;
}

export async function recordAuditLog(params: {
  actorId?: string | null;
  actorType: AuditActorType;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        actorType: params.actorType,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadataJson: params.metadata ?? undefined,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error('[auditLog] Failed to record audit entry:', err);
  }
}
