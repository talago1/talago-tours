import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function GET(request: NextRequest) {
  try {
    const city = request.headers.get('x-vercel-ip-city')?.toLowerCase() || '';
    const country = request.headers.get('x-vercel-ip-country')?.toUpperCase() || '';
    const latStr = request.headers.get('x-vercel-ip-latitude');
    const lngStr = request.headers.get('x-vercel-ip-longitude');

    const destinations = await prisma.destination.findMany({
      where: { isVisible: true },
      select: { slug: true, name: true, city: true, latitude: true, longitude: true },
    });

    if (destinations.length === 0) {
      return NextResponse.json({ destination: null, destinationName: null, city, country, method: 'none' });
    }

    if (city) {
      const matched = destinations.find(
        (d) =>
          d.name.toLowerCase().includes(city) ||
          (d.city && d.city.toLowerCase().includes(city)) ||
          d.slug.toLowerCase().includes(city)
      );
      if (matched) {
        return NextResponse.json({
          destination: matched.slug,
          destinationName: matched.name,
          city,
          country,
          method: 'city_match',
        });
      }
    }

    if (latStr && lngStr) {
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);
      if (!isNaN(lat) && !isNaN(lng)) {
        let closest: { slug: string; name: string } | null = null;
        let minDistance = Infinity;
        for (const d of destinations) {
          if (d.latitude == null || d.longitude == null) continue;
          const dist = getDistanceKm(lat, lng, d.latitude, d.longitude);
          if (dist < minDistance) {
            minDistance = dist;
            closest = { slug: d.slug, name: d.name };
          }
        }
        if (closest && minDistance <= 250) {
          return NextResponse.json({
            destination: closest.slug,
            destinationName: closest.name,
            city,
            country,
            method: 'geo_proximity',
            distanceKm: Math.round(minDistance),
          });
        }
      }
    }

    return NextResponse.json({
      destination: destinations[0].slug,
      destinationName: destinations[0].name,
      city,
      country,
      method: 'default_first',
    });
  } catch {
    return NextResponse.json({ destination: null, destinationName: null, method: 'fallback' });
  }
}
