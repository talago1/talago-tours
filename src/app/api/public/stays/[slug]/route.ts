import { NextRequest, NextResponse } from 'next/server';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { getPublishedStayBySlug } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: { slug: string } },
) {
  if (!(await isFeatureEnabled('domain.stays'))) {
    return NextResponse.json({ error: 'Stays domain is currently disabled' }, { status: 404 });
  }

  const locale = request.nextUrl.searchParams.get('locale') || 'en';
  const stay = await getPublishedStayBySlug(context.params.slug, locale);

  if (!stay) {
    return NextResponse.json({ error: 'Property not found' }, { status: 404 });
  }

  return NextResponse.json({ stay });
}
