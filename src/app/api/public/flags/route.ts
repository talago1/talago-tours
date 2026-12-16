import { NextResponse } from 'next/server';
import { isFeatureEnabled } from '@/core/flags/featureFlags';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [experiences, stays, supplier, affiliate] = await Promise.all([
    isFeatureEnabled('domain.experiences'),
    isFeatureEnabled('domain.stays'),
    isFeatureEnabled('portal.supplier'),
    isFeatureEnabled('portal.affiliate'),
  ]);

  return NextResponse.json({ experiences, stays, supplier, affiliate });
}
