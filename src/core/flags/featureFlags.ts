import { FeatureFlagScope } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { recordAuditLog } from '@/core/audit/auditLog';

export interface DefaultFlagDefinition {
  key: string;
  enabled: boolean;
  scope: FeatureFlagScope;
  description: string;
}

export const DEFAULT_FEATURE_FLAGS: DefaultFlagDefinition[] = [
  // Portals
  { key: 'portal.supplier', enabled: true, scope: 'PORTAL', description: 'Enable Supplier Portal (/supplier)' },
  { key: 'portal.affiliate', enabled: true, scope: 'PORTAL', description: 'Enable Affiliate Portal (/affiliate)' },

  // Commercial Domains
  { key: 'domain.experiences', enabled: true, scope: 'DOMAIN', description: 'Enable Experiences domain' },
  { key: 'domain.stays', enabled: true, scope: 'DOMAIN', description: 'Enable Stays & Property Marketplace domain' },
  { key: 'stays.short_term', enabled: true, scope: 'DOMAIN', description: 'Enable Short-Term Stays' },
  { key: 'stays.long_term', enabled: true, scope: 'DOMAIN', description: 'Enable Long-Term Rentals' },
  { key: 'stays.for_sale', enabled: true, scope: 'DOMAIN', description: 'Enable Property for Sale enquiries' },

  // Authentication Methods
  { key: 'auth.email_password', enabled: true, scope: 'AUTH', description: 'Email & Password login/registration' },
  { key: 'auth.google', enabled: true, scope: 'AUTH', description: 'Google Sign-In' },
  { key: 'auth.phone', enabled: true, scope: 'AUTH', description: 'Phone number OTP authentication' },
  { key: 'auth.whatsapp_otp', enabled: true, scope: 'AUTH', description: 'WhatsApp OTP authentication' },
  { key: 'auth.telegram', enabled: true, scope: 'AUTH', description: 'Telegram Login' },

  // Notification Channels
  { key: 'channel.in_app', enabled: true, scope: 'CHANNEL', description: 'Internal customer messaging & notifications' },
  { key: 'channel.email', enabled: true, scope: 'CHANNEL', description: 'Email notifications' },
  { key: 'channel.whatsapp', enabled: true, scope: 'CHANNEL', description: 'WhatsApp external notifications' },
  { key: 'channel.telegram', enabled: true, scope: 'CHANNEL', description: 'Telegram notifications' },
  { key: 'channel.sms', enabled: false, scope: 'CHANNEL', description: 'SMS notifications' },

  // AI Assistants
  { key: 'ai.experiences', enabled: true, scope: 'AI', description: 'AI Experience Creation Assistant' },
  { key: 'ai.stays', enabled: true, scope: 'AI', description: 'AI Stay Creation Assistant' },
  { key: 'ai.content', enabled: true, scope: 'AI', description: 'Global AI Content Management' },
];

const DEFAULT_MAP = new Map(DEFAULT_FEATURE_FLAGS.map((f) => [f.key, f]));

export async function isFeatureEnabled(key: string): Promise<boolean> {
  try {
    const row = await prisma.featureFlag.findUnique({
      where: { key },
      select: { enabled: true },
    });
    if (row) return row.enabled;
  } catch (err) {
    console.warn(`[featureFlags] DB lookup failed for ${key}, using default:`, err);
  }
  return DEFAULT_MAP.get(key)?.enabled ?? false;
}

export async function getAllFeatureFlags() {
  const rows = await prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
  const rowMap = new Map(rows.map((r) => [r.key, r]));

  const merged = DEFAULT_FEATURE_FLAGS.map((def) => {
    const existing = rowMap.get(def.key);
    return existing
      ? existing
      : {
          key: def.key,
          enabled: def.enabled,
          scope: def.scope,
          description: def.description,
          configJson: null,
          updatedBy: null,
          updatedAt: null,
        };
  });

  // Append any custom DB-only flags
  for (const row of rows) {
    if (!DEFAULT_MAP.has(row.key)) {
      merged.push(row);
    }
  }

  return merged;
}

export async function setFeatureFlag(params: {
  key: string;
  enabled: boolean;
  scope?: FeatureFlagScope;
  description?: string;
  actorId?: string | null;
  ipAddress?: string | null;
}) {
  const def = DEFAULT_MAP.get(params.key);
  const scope = params.scope ?? def?.scope ?? 'MODULE';
  const description = params.description ?? def?.description ?? null;

  const updated = await prisma.featureFlag.upsert({
    where: { key: params.key },
    create: {
      key: params.key,
      enabled: params.enabled,
      scope,
      description,
      updatedBy: params.actorId ?? 'admin',
    },
    update: {
      enabled: params.enabled,
      ...(params.description !== undefined ? { description: params.description } : {}),
      updatedBy: params.actorId ?? 'admin',
    },
  });

  await recordAuditLog({
    actorId: params.actorId ?? null,
    actorType: 'ADMIN',
    action: 'FEATURE_FLAG_UPDATED',
    entityType: 'FeatureFlag',
    entityId: params.key,
    metadata: { enabled: params.enabled, scope },
    ipAddress: params.ipAddress ?? null,
  });

  return updated;
}
