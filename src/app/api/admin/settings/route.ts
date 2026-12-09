import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_SETTINGS,
  isSettingsKey,
  mergeSystemSettings,
  parseSettingValue,
  serializeSettingValue,
  SETTINGS_KEYS,
} from '@/lib/systemSettings';
import { sanitizeSettingsForClient, getSecretCredentialStatuses } from '@/core/crypto/secrets';
import { recordAuditLog, getRequestIp } from '@/core/audit/auditLog';

export type SystemSettingsPayload = typeof DEFAULT_SETTINGS;

export async function GET() {
  try {
    const settings = await prisma.systemSetting.findMany();
    const settingsMap: Record<string, unknown> = {};
    for (const s of settings) {
      settingsMap[s.key] = parseSettingValue(s.value, s.value);
    }

    const secretStatuses = await getSecretCredentialStatuses();

    return NextResponse.json({
      settings: sanitizeSettingsForClient(mergeSystemSettings(settingsMap)),
      defaults: sanitizeSettingsForClient(DEFAULT_SETTINGS),
      credentialsStatus: {
        telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_ADMIN_CHAT_ID),
        whatsapp: Boolean(process.env.GREEN_API_ID && process.env.GREEN_API_TOKEN),
        email: Boolean(process.env.RESEND_API_KEY),
        paymob: Boolean(process.env.PAYMOB_API_KEY && process.env.PAYMOB_HMAC_SECRET),
        aiEnv: Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY),
      },
      vaultCredentials: secretStatuses,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { key, value } = body;

    if (!key || typeof key !== 'string') {
      return NextResponse.json(
        { error: 'Setting key is required' },
        { status: 400 },
      );
    }

    if (!isSettingsKey(key)) {
      return NextResponse.json(
        { error: `Invalid setting key. Must be one of: ${SETTINGS_KEYS.join(', ')}` },
        { status: 400 },
      );
    }

    const setting = await prisma.systemSetting.upsert({
      where: { key },
      create: { key, value: serializeSettingValue(value) },
      update: { value: serializeSettingValue(value) },
    });

    revalidateTag('settings');
    revalidateTag('homepage');

    await recordAuditLog({
      actorType: 'ADMIN',
      action: 'SYSTEM_SETTING_UPDATED',
      entityType: 'SystemSetting',
      entityId: key,
      ipAddress: getRequestIp(request),
    });

    return NextResponse.json({
      ...setting,
      value: sanitizeSettingsForClient(parseSettingValue(setting.value, setting.value)),
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update setting' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    for (const [key, value] of Object.entries(body)) {
      if (!isSettingsKey(key)) continue;
      await prisma.systemSetting.upsert({
        where: { key },
        create: { key, value: serializeSettingValue(value) },
        update: { value: serializeSettingValue(value) },
      });
    }

    revalidateTag('settings');
    revalidateTag('homepage');

    const settings = await prisma.systemSetting.findMany();
    const settingsMap: Record<string, unknown> = {};
    for (const s of settings) {
      settingsMap[s.key] = parseSettingValue(s.value, s.value);
    }

    return NextResponse.json({
      settings: sanitizeSettingsForClient(mergeSystemSettings(settingsMap)),
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to save settings' },
      { status: 500 },
    );
  }
}
