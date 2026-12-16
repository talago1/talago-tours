import { NextRequest, NextResponse } from 'next/server';
import { StayPropertyType, StayPurpose } from '@prisma/client';
import { isStaysModuleEnabled, listPublishedStays } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await isStaysModuleEnabled())) {
    return NextResponse.json({ error: 'Stays module is disabled' }, { status: 404 });
  }

  const sp = request.nextUrl.searchParams;
  const stays = await listPublishedStays({
    locale: sp.get('locale') || 'en',
    purpose: (sp.get('purpose') as StayPurpose) || undefined,
    propertyType: (sp.get('propertyType') as StayPropertyType) || undefined,
    destinationSlug: sp.get('destination') || undefined,
    query: sp.get('q') || undefined,
    limit: sp.get('limit') ? Number(sp.get('limit')) : undefined,
  });

  return NextResponse.json({ stays });
}
