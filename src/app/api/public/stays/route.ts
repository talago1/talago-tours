import { NextRequest, NextResponse } from 'next/server';
import { StayPropertyType, StayPurpose } from '@prisma/client';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { listPublishedStays } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await isFeatureEnabled('domain.stays'))) {
    return NextResponse.json({ error: 'Stays domain is currently disabled' }, { status: 404 });
  }

  try {
    const sp = request.nextUrl.searchParams;
    const stays = await listPublishedStays({
      locale: sp.get('locale') || 'en',
      purpose: (sp.get('purpose') as StayPurpose) || undefined,
      propertyType: (sp.get('propertyType') as StayPropertyType) || undefined,
      destinationSlug: sp.get('destination') || undefined,
      guests: sp.get('guests') ? Number(sp.get('guests')) : undefined,
      query: sp.get('q') || undefined,
      limit: sp.get('limit') ? Number(sp.get('limit')) : undefined,
    });

    return NextResponse.json({ stays });
  } catch (err) {
    console.error('[GET /api/public/stays] Error:', err);
    return NextResponse.json({ error: 'Failed to load stays' }, { status: 500 });
  }
}
