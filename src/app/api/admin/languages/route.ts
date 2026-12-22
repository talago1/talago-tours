import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminRequest } from '@/utils/adminAuth';

export const dynamic = 'force-dynamic';

const DEFAULT_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧', direction: 'ltr', isDefault: true, isEnabled: true, sortOrder: 0 },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇪🇬', direction: 'rtl', isDefault: false, isEnabled: true, sortOrder: 1 },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 2 },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 3 },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 4 },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 5 },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', flag: '🇵🇱', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 6 },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 7 },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', flag: '🇺🇦', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 8 },
];

export async function GET() {
  try {
    let languages = await prisma.language.findMany({ orderBy: { sortOrder: 'asc' } });
    if (languages.length === 0) {
      await prisma.language.createMany({ data: DEFAULT_LANGUAGES, skipDuplicates: true });
      languages = await prisma.language.findMany({ orderBy: { sortOrder: 'asc' } });
    }
    return NextResponse.json({ languages });
  } catch {
    return NextResponse.json({ languages: DEFAULT_LANGUAGES });
  }
}

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const code = String(body?.code || '').trim().toLowerCase();
    const name = String(body?.name || '').trim();
    const nativeName = String(body?.nativeName || name).trim();
    if (!code || !name) {
      return NextResponse.json({ error: 'code and name are required' }, { status: 400 });
    }
    const language = await prisma.language.upsert({
      where: { code },
      create: {
        code,
        name,
        nativeName,
        flag: String(body?.flag || '🌐'),
        direction: body?.direction === 'rtl' ? 'rtl' : 'ltr',
        isEnabled: body?.isEnabled !== false,
        sortOrder: Number(body?.sortOrder ?? 99),
      },
      update: {
        name,
        nativeName,
        flag: body?.flag ? String(body.flag) : undefined,
        direction: body?.direction === 'rtl' ? 'rtl' : 'ltr',
        isEnabled: typeof body?.isEnabled === 'boolean' ? body.isEnabled : undefined,
      },
    });
    return NextResponse.json({ language });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to save language' }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const code = String(body?.code || '').trim().toLowerCase();
    if (!code) return NextResponse.json({ error: 'code is required' }, { status: 400 });
    const language = await prisma.language.update({
      where: { code },
      data: {
        ...(typeof body.isEnabled === 'boolean' ? { isEnabled: body.isEnabled } : {}),
        ...(typeof body.sortOrder === 'number' ? { sortOrder: body.sortOrder } : {}),
        ...(body.direction === 'rtl' || body.direction === 'ltr' ? { direction: body.direction } : {}),
      },
    });
    return NextResponse.json({ language });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to update language' }, { status: 400 });
  }
}
