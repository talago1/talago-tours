import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const outDir = path.join(process.cwd(), 'prisma', 'seed', 'raw');
  fs.mkdirSync(outDir, { recursive: true });

  // 1. Export live tours, destinations, and zones (content only — zero bookings/reviews/users)
  const [liveTours, liveDestinations, liveZones] = await Promise.all([
    prisma.tour.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        slug: true,
        vertical: true,
        type: true,
        category: true,
        translations: true,
        cardExcerpt: true,
        highlights: true,
        inclusions: true,
        exclusions: true,
        itinerary: true,
        whatToBring: true,
        pickupType: true,
        pickupDescription: true,
        pickupTime: true,
        pickupTimes: true,
        meetingPointName: true,
        meetingPointAddress: true,
        meetingPointLat: true,
        meetingPointLng: true,
        meetingPointLandmark: true,
        meetingPointInstructions: true,
        cancellationPolicy: true,
        freeCancellationHours: true,
        duration: true,
        durationHours: true,
        coverImage: true,
        thumbnailUrl: true,
        galleryImages: true,
        images: true,
        guideLanguages: true,
        destinationId: true,
        zoneId: true,
      },
    }),
    prisma.destination.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        countryCode: true,
        region: true,
        city: true,
        continent: true,
        currency: true,
        translations: true,
        description: true,
        imageUrl: true,
        latitude: true,
        longitude: true,
        timezone: true,
      },
    }),
    prisma.zone.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        pickupOffset: true,
        location: true,
        pickupWindow: true,
        instructions: true,
        isActive: true,
        destinationId: true,
        transferFee: true,
      },
    }),
  ]);

  fs.writeFileSync(
    path.join(outDir, 'live_catalog.json'),
    JSON.stringify({ exportedAt: new Date().toISOString(), destinations: liveDestinations, zones: liveZones, tours: liveTours }, null, 2),
    'utf8',
  );

  // 2. Export reusable content from catalog snapshot JSONs in scripts/data/sources/
  const sourcesDir = path.join(process.cwd(), 'scripts', 'data', 'sources');
  const snapshotContent = [];
  if (fs.existsSync(sourcesDir)) {
    for (const file of fs.readdirSync(sourcesDir)) {
      if (!file.endsWith('.json')) continue;
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(sourcesDir, file), 'utf8'));
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.tours) ? raw.tours : [];
        for (const item of list) {
          snapshotContent.push({
            sourceFile: file,
            title: item.title || item.name || null,
            slug: item.slug || null,
            destination: item.destination || item.city || null,
            category: item.category || null,
            description: item.description || null,
            highlights: Array.isArray(item.highlights) ? item.highlights : [],
            inclusions: Array.isArray(item.inclusions) ? item.inclusions : [],
            exclusions: Array.isArray(item.exclusions) ? item.exclusions : [],
            itinerary: item.itinerary || null,
            pickupNotes: item.pickupDescription || item.pickup || null,
            images: Array.isArray(item.images) ? item.images : item.coverImage ? [item.coverImage] : [],
          });
        }
      } catch {
        // skip unreadable file
      }
    }
  }

  fs.writeFileSync(
    path.join(outDir, 'snapshot_catalog.json'),
    JSON.stringify({ exportedAt: new Date().toISOString(), count: snapshotContent.length, items: snapshotContent }, null, 2),
    'utf8',
  );

  console.log(`[export-seed-raw] Exported ${liveTours.length} live tours, ${liveDestinations.length} destinations, ${liveZones.length} zones, and ${snapshotContent.length} snapshot items to prisma/seed/raw/`);
}

main()
  .catch((err) => {
    console.error('[export-seed-raw] FAILED:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
