import { NextResponse } from 'next/server';
import { getGeographyTree } from '@/core/geography/geographyService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const countries = await getGeographyTree(false);
    return NextResponse.json({ countries });
  } catch (err) {
    console.error('[GET /api/public/geography] Error:', err);
    return NextResponse.json({ error: 'Failed to load geography' }, { status: 500 });
  }
}
