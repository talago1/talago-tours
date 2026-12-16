import { NextResponse } from 'next/server';
import { isStaysModuleEnabled } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export async function GET() {
  const stays = await isStaysModuleEnabled();
  return NextResponse.json({ stays });
}
