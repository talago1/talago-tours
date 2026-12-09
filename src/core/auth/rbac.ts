import type { NextRequest } from 'next/server';
import { PlatformRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, TalagoSessionUser } from '@/server/auth';
import { isAdminRequest } from '@/utils/adminAuth';
import { recordAuditLog, getRequestIp } from '@/core/audit/auditLog';

if (typeof window !== 'undefined') {
  throw new Error('Security Violation: core/auth/rbac cannot be imported into client bundle.');
}

export const DEFAULT_ROLE_PERMISSIONS: Record<PlatformRole, string[]> = {
  CUSTOMER: ['account.read', 'account.write', 'bookings.create', 'bookings.read_own', 'enquiries.create'],
  SUPPLIER: [
    'supplier.portal',
    'experiences.create_draft',
    'experiences.edit_own',
    'stays.create_draft',
    'stays.edit_own',
    'bookings.read_supplier',
    'finance.read_supplier',
  ],
  AFFILIATE: ['affiliate.portal', 'affiliate.links', 'affiliate.withdraw'],
  STAFF: [
    'admin.portal',
    'listings.review',
    'bookings.manage',
    'support.messages',
    'translations.manage',
  ],
  ADMIN: ['*'],
};

export interface AuthContext {
  authenticated: boolean;
  isAdminToken: boolean;
  userId: string | null;
  session: TalagoSessionUser | null;
  roles: PlatformRole[];
}

export async function getUserRoles(userId: string): Promise<PlatformRole[]> {
  const assignments = await prisma.userRoleAssignment.findMany({
    where: { userId, isActive: true, archivedAt: null },
    select: { role: true },
  });

  if (assignments.length === 0) {
    return ['CUSTOMER'];
  }
  return Array.from(new Set(assignments.map((a) => a.role)));
}

export async function getAuthContext(request: NextRequest): Promise<AuthContext> {
  if (isAdminRequest(request)) {
    return {
      authenticated: true,
      isAdminToken: true,
      userId: null,
      session: null,
      roles: ['ADMIN'],
    };
  }

  const session = await getSessionFromRequest(request);
  if (!session) {
    return {
      authenticated: false,
      isAdminToken: false,
      userId: null,
      session: null,
      roles: [],
    };
  }

  const dbRoles = await getUserRoles(session.id);
  const roles = new Set<PlatformRole>(dbRoles);
  if (session.role === 'ADMIN') roles.add('ADMIN');
  if (session.role === 'PARTNER') roles.add('SUPPLIER');

  return {
    authenticated: true,
    isAdminToken: false,
    userId: session.id,
    session,
    roles: Array.from(roles),
  };
}

export async function hasPermission(roles: PlatformRole[], permission: string): Promise<boolean> {
  if (roles.includes('ADMIN')) return true;

  // Check DB overrides first
  const overrides = await prisma.rolePermission.findMany({
    where: { role: { in: roles }, permission },
  });

  if (overrides.some((o) => o.isGranted)) return true;

  const explicitlyDeniedAll =
    overrides.length > 0 && overrides.every((o) => !o.isGranted);
  if (explicitlyDeniedAll) return false;

  return roles.some((r) => {
    const defaults = DEFAULT_ROLE_PERMISSIONS[r] || [];
    return defaults.includes('*') || defaults.includes(permission);
  });
}

export async function requireAuth(request: NextRequest): Promise<AuthContext | null> {
  const ctx = await getAuthContext(request);
  return ctx.authenticated ? ctx : null;
}

export async function requireRole(
  request: NextRequest,
  allowedRoles: PlatformRole[],
): Promise<AuthContext | null> {
  const ctx = await getAuthContext(request);
  if (!ctx.authenticated) return null;
  if (ctx.roles.includes('ADMIN')) return ctx;
  const ok = ctx.roles.some((r) => allowedRoles.includes(r));
  return ok ? ctx : null;
}

export async function requirePermission(
  request: NextRequest,
  permission: string,
): Promise<AuthContext | null> {
  const ctx = await getAuthContext(request);
  if (!ctx.authenticated) return null;
  const ok = await hasPermission(ctx.roles, permission);
  return ok ? ctx : null;
}

export async function grantUserRole(params: {
  userId: string;
  role: PlatformRole;
  grantedBy?: string | null;
  request?: NextRequest;
}) {
  const assignment = await prisma.userRoleAssignment.upsert({
    where: { userId_role: { userId: params.userId, role: params.role } },
    create: {
      userId: params.userId,
      role: params.role,
      isActive: true,
      grantedBy: params.grantedBy ?? 'admin',
      archivedAt: null,
    },
    update: {
      isActive: true,
      grantedBy: params.grantedBy ?? 'admin',
      archivedAt: null,
    },
  });

  await recordAuditLog({
    actorId: params.grantedBy ?? null,
    actorType: 'ADMIN',
    action: 'ROLE_GRANTED',
    entityType: 'UserRoleAssignment',
    entityId: assignment.id,
    metadata: { userId: params.userId, role: params.role },
    ipAddress: getRequestIp(params.request),
  });

  return assignment;
}
