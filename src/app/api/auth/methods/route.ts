import { NextResponse } from 'next/server';
import { getAuthMethodsAvailability } from '@/core/auth/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const methods = await getAuthMethodsAvailability();
  return NextResponse.json({ methods });
}
