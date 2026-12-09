import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/core/auth/rbac';
import {
  getGeographyTree,
  upsertCountry,
  upsertRegion,
  upsertCity,
} from '@/core/geography/geographyService';
import { prisma } from '@/lib/prisma';
import { recordAuditLog, getRequestIp } from '@/core/audit/auditLog';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requirePermission(request, 'settings.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const countries = await getGeographyTree(true);
  return NextResponse.json({ countries });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, 'settings.manage');
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const level = body?.level;

    if (level === 'country') {
      if (!body?.code || !body?.name) {
        return NextResponse.json({ error: 'code and name are required' }, { status: 400 });
      }
      const country = await upsertCountry(body);
      await recordAuditLog({
        actorId: auth.userId,
        actorType: 'ADMIN',
        action: 'GEOGRAPHY_COUNTRY_UPSERTED',
        entityType: 'Country',
        entityId: country.id,
        ipAddress: getRequestIp(request),
      });
      return NextResponse.json({ country });
    }

    if (level === 'region') {
      if (!body?.countryId || !body?.slug || !body?.name) {
        return NextResponse.json({ error: 'countryId, slug, and name are required' }, { status: 400 });
      }
      const region = await upsertRegion(body);
      await recordAuditLog({
        actorId: auth.userId,
        actorType: 'ADMIN',
        action: 'GEOGRAPHY_REGION_UPSERTED',
        entityType: 'Region',
        entityId: region.id,
        ipAddress: getRequestIp(request),
      });
      return NextResponse.json({ region });
    }

    if (level === 'city') {
      if (!body?.countryId || !body?.slug || !body?.name) {
        return NextResponse.json({ error: 'countryId, slug, and name are required' }, { status: 400 });
      }
      const city = await upsertCity(body);
      await recordAuditLog({
        actorId: auth.userId,
        actorType: 'ADMIN',
        action: 'GEOGRAPHY_CITY_UPSERTED',
        entityType: 'City',
        entityId: city.id,
        ipAddress: getRequestIp(request),
      });
      return NextResponse.json({ city });
    }

    if (level === 'linkDestination') {
      if (!body?.destinationId || !body?.cityId) {
        return NextResponse.json({ error: 'destinationId and cityId are required' }, { status: 400 });
      }
      const destination = await prisma.destination.update({
        where: { id: body.destinationId },
        data: { cityId: body.cityId },
      });
      await recordAuditLog({
        actorId: auth.userId,
        actorType: 'ADMIN',
        action: 'GEOGRAPHY_DESTINATION_LINKED',
        entityType: 'Destination',
        entityId: destination.id,
        metadata: { cityId: body.cityId },
        ipAddress: getRequestIp(request),
      });
      return NextResponse.json({ destination });
    }

    return NextResponse.json(
      { error: 'Invalid level. Must be country, region, city, or linkDestination' },
      { status: 400 },
    );
  } catch (err) {
    console.error('[POST /api/admin/geography] Error:', err);
    return NextResponse.json({ error: 'Failed to update geography' }, { status: 500 });
  }
}
