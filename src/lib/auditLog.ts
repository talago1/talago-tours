import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export interface AuditLogInput {
  actorUserId?: string | null;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
}

export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorUserId: input.actorUserId ?? null,
      actorRole: input.actorRole ?? 'ADMIN',
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      beforeJson: input.before ?? undefined,
      afterJson: input.after ?? undefined,
    },
  });
}
