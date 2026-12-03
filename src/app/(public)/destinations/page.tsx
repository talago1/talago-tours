import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import type { Metadata } from 'next';
import { Globe2 } from 'lucide-react';
import DestinationsDirectoryClient, { type DirectoryDestination } from './DestinationsDirectoryClient';

export const revalidate = 300;

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://talago-tours.com';

export const metadata: Metadata = {
  title: 'Global Destinations Hub | Experiences, Stays & Transfers | TALAGO',
  description:
    'Explore curated global destinations across Africa, Europe, Asia, and the Middle East — discover top experiences, stays, airport transfers, and local services.',
  alternates: {
    canonical: `${baseUrl}/destinations`,
  },
};

const getCachedDestinationsDirectory = unstable_cache(
  async (): Promise<DirectoryDestination[]> => {
    const rows = await prisma.destination.findMany({
      where: { isVisible: true },
      orderBy: [{ name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
        countryCode: true,
        continent: true,
        region: true,
        city: true,
        translations: true,
        tours: {
          where: {
            OR: [{ status: 'ACTIVE' }, { status: 'PUBLISHED' }, { status: null }],
          },
          select: {
            id: true,
            vertical: true,
          },
        },
      },
    });

    return rows.map((d) => {
      const verticalCounts: Record<string, number> = {
        EXPERIENCE: 0,
        STAY: 0,
        TRANSFER: 0,
        SERVICE: 0,
      };
      for (const t of d.tours) {
        const key = t.vertical || 'EXPERIENCE';
        verticalCounts[key] = (verticalCounts[key] || 0) + 1;
      }

      return {
        id: d.id,
        name: d.name,
        slug: d.slug,
        description: d.description,
        imageUrl: d.imageUrl,
        countryCode: d.countryCode,
        continent: d.continent,
        region: d.region,
        city: d.city,
        translations: (d.translations as Record<string, { name?: string; description?: string }>) || {},
        totalListings: d.tours.length,
        verticalCounts,
      };
    });
  },
  ['public-destinations-directory-v1'],
  { revalidate: 300, tags: ['destinations', 'tours'] }
);

export default async function DestinationsPage() {
  const destinations = await getCachedDestinationsDirectory();

  return (
    <main className="min-h-screen bg-[#070F1E] text-[#F8FAFC]">
      {/* Hero Header */}
      <section className="relative overflow-hidden border-b border-white/10 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        <div className="pointer-events-none absolute -left-20 top-10 h-80 w-80 rounded-full bg-[#00E5FF]/10 blur-[120px]" />
        <div className="pointer-events-none absolute right-10 top-10 h-80 w-80 rounded-full bg-[#FFD700]/10 blur-[120px]" />

        <div className="relative mx-auto max-w-7xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.22em] text-[#00E5FF] backdrop-blur-md">
            <Globe2 className="h-3.5 w-3.5" />
            <span>Global Destinations</span>
          </div>
          <h1 className="mt-5 text-3xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
            Explore Every Corner of the World
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Curated destination hubs connecting travelers with vetted local experiences, stays, private transfers, and concierge services worldwide.
          </p>
        </div>
      </section>

      {/* Interactive Directory */}
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
        <DestinationsDirectoryClient destinations={destinations} />
      </section>
    </main>
  );
}
