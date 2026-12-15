import { NextRequest, NextResponse } from 'next/server';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { getPublishedExperienceBySlug } from '@/domains/experiences/experienceService';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: { slug: string } },
) {
  if (!(await isFeatureEnabled('domain.experiences'))) {
    return NextResponse.json({ error: 'Experiences are currently disabled' }, { status: 404 });
  }

  const locale = request.nextUrl.searchParams.get('locale') || 'en';
  const experience = await getPublishedExperienceBySlug(context.params.slug, locale);

  if (!experience) {
    return NextResponse.json({ error: 'Experience not found' }, { status: 404 });
  }

  return NextResponse.json({ experience });
}
