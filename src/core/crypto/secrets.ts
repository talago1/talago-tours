import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

if (typeof window !== 'undefined') {
  throw new Error('Security Violation: core/crypto/secrets cannot be imported into client bundle.');
}

const ENCRYPTION_ALGO = 'aes-256-gcm';
const IV_BYTES = 12;

function getMasterKey(): Buffer {
  const raw =
    process.env.CREDENTIAL_ENCRYPTION_KEY ||
    process.env.SESSION_SECRET ||
    process.env.ADMIN_API_TOKEN ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!raw || raw.trim().length < 16) {
    throw new Error('Server encryption secret is not configured.');
  }

  return crypto.createHmac('sha256', raw.trim()).update('talago-credential-vault-v1').digest();
}

export function encryptSecret(plaintext: string): string {
  const key = getMasterKey();
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSecret(payload: string): string {
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted credential payload');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const key = getMasterKey();
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const data = Buffer.from(dataB64, 'base64');

  const decipher = crypto.createDecipheriv(ENCRYPTION_ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export function maskSecret(value: string | null | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (trimmed.length <= 4) return '••••';
  return `••••${trimmed.slice(-4)}`;
}

const SENSITIVE_KEY_PATTERN = /(apiKey|api_key|secret|password|token|privateKey|webhookSecret|hmac|credential)/i;

/**
 * Recursively redacts/masks secret-bearing fields before any settings payload
 * is serialized to an Admin or browser JSON response.
 */
export function sanitizeSettingsForClient<T>(input: T): T {
  if (input === null || input === undefined) return input;
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeSettingsForClient(item)) as unknown as T;
  }
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key) && typeof val === 'string' && val.length > 0) {
        out[key] = maskSecret(val);
      } else {
        out[key] = sanitizeSettingsForClient(val);
      }
    }
    return out as T;
  }
  return input;
}

export async function saveSecretCredential(params: {
  key: string;
  category: 'AI' | 'PAYMENT' | 'EMAIL' | 'AUTH' | 'NOTIFICATION';
  plaintextValue: string;
  updatedBy?: string;
}): Promise<{ key: string; lastFour: string; isConfigured: boolean }> {
  const clean = params.plaintextValue.trim();
  const encryptedValue = encryptSecret(clean);
  const lastFour = clean.length >= 4 ? clean.slice(-4) : '****';

  await prisma.secretCredential.upsert({
    where: { key: params.key },
    create: {
      key: params.key,
      category: params.category,
      encryptedValue,
      lastFour,
      isConfigured: true,
      updatedBy: params.updatedBy,
    },
    update: {
      category: params.category,
      encryptedValue,
      lastFour,
      isConfigured: true,
      updatedBy: params.updatedBy,
    },
  });

  return { key: params.key, lastFour, isConfigured: true };
}

export async function getSecretCredential(key: string): Promise<string | null> {
  const row = await prisma.secretCredential.findUnique({ where: { key } });
  if (!row || !row.isConfigured) return null;
  try {
    return decryptSecret(row.encryptedValue);
  } catch {
    return null;
  }
}

export async function getSecretCredentialStatuses(category?: string) {
  const rows = await prisma.secretCredential.findMany({
    where: category ? { category } : undefined,
    select: {
      key: true,
      category: true,
      lastFour: true,
      isConfigured: true,
      keyVersion: true,
      updatedAt: true,
    },
    orderBy: { key: 'asc' },
  });

  return rows.map((r) => ({
    key: r.key,
    category: r.category,
    isConfigured: r.isConfigured,
    masked: r.lastFour ? `••••${r.lastFour}` : '••••',
    keyVersion: r.keyVersion,
    updatedAt: r.updatedAt,
  }));
}
