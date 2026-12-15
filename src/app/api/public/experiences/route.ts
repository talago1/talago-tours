import { NextRequest, NextResponse } from 'next/server';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { listPublishedExperiences } from '@/domains/experiences/experienceService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await isFeatureEnabled('domain.experiences'))) {
    return NextResponse.json({ error: 'Experiences are currently disabled' }, { status: 404 });
  }

  try {
    const sp = request.nextUrl.searchParams;
    const experiences = await listPublishedExperiences({
      locale: sp.get('locale') || 'en',
      category: sp.get('category') || undefined,
      destinationSlug: sp.get('destination') || undefined,
      query: sp.get('q') || undefined,
      limit: sp.get('limit') ? Number(sp.get('limit')) : undefined,
    });

    return NextResponse.json({ experiences });
  } catch (err) {
    console.error('[GET /api/public/experiences] Error:', err);
    return NextResponse.json({ error: 'Failed to load experiences' }, { status: 500 });
  }
}
