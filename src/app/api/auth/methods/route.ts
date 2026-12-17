import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseSettingValue, serializeSettingValue } from '@/lib/systemSettings';
import { isAdminRequest } from '@/utils/adminAuth';

export const dynamic = 'force-dynamic';

export interface AuthMethodsConfig {
  emailPassword: boolean;
  google: boolean;
  telegram: boolean;
  whatsappOtp: boolean;
}

const DEFAULT_AUTH_METHODS: AuthMethodsConfig = {
  emailPassword: true,
  google: true,
  telegram: true,
  whatsappOtp: false,
};

export async function GET() {
  try {
    const setting = await prisma.systemSetting.findUnique({ where: { key: 'authMethods' } });
    const config = setting
      ? { ...DEFAULT_AUTH_METHODS, ...parseSettingValue<Partial<AuthMethodsConfig>>(setting.value, {}) }
      : DEFAULT_AUTH_METHODS;
    return NextResponse.json(config);
  } catch {
    return NextResponse.json(DEFAULT_AUTH_METHODS);
  }
}

export async function PUT(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const next: AuthMethodsConfig = {
      emailPassword: body.emailPassword !== false,
      google: body.google !== false,
      telegram: body.telegram !== false,
      whatsappOtp: Boolean(body.whatsappOtp),
    };
    await prisma.systemSetting.upsert({
      where: { key: 'authMethods' },
      create: { key: 'authMethods', value: serializeSettingValue(next) },
      update: { value: serializeSettingValue(next) },
    });
    return NextResponse.json(next);
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed' }, { status: 400 });
  }
}
