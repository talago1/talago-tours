import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { isStaysModuleEnabled } from '@/domains/stays/stayService';
import { formatMinorMoney } from '@/core/money/money';
import PublicTourCard from '@/components/tours/PublicTourCard';

export const dynamic = 'force-dynamic';

const COUNTRY_NAMES: Record<string, string> = {
  EG: 'Egypt',
  TR: 'Turkey',
  AE: 'United Arab Emirates',
  SA: 'Saudi Arabia',
  GR: 'Greece',
  FR: 'France',
  IT: 'Italy',
  ES: 'Spain',
};

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const dest = await prisma.destination.findUnique({
    where: { slug: params.slug },
    select: { name: true, countryCode: true, description: true },
  });
  if (!dest) return { title: 'Destination | TALAGO' };
  const country = COUNTRY_NAMES[dest.countryCode] || dest.countryCode;
  return {
    title: `${dest.name}, ${country} — Experiences & Stays | TALAGO`,
    description: dest.description || `Explore experiences and stays in ${dest.name}, ${country}.`,
    alternates: { canonical: `/destinations/${params.slug}` },
  };
}

export default async function DestinationSlugPage({ params }: { params: { slug: string } }) {
  const dest = await prisma.destination.findUnique({
    where: { slug: params.slug },
  });
  if (!dest) notFound();

  const [staysEnabled, tours, stays] = await Promise.all([
    isStaysModuleEnabled(),
    prisma.tour.findMany({
      where: { destinationId: dest.id, status: 'ACTIVE' },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 24,
      include: { destination: { select: { id: true, name: true, slug: true } } },
    }),
    prisma.stayProperty.findMany({
      where: { destinationId: dest.id, status: 'PUBLISHED', archivedAt: null },
      orderBy: { publishedAt: 'desc' },
      take: 12,
      include: { translations: { where: { locale: 'en' }, take: 1 } },
    }),
  ]);

  const countryName = COUNTRY_NAMES[dest.countryCode] || dest.countryCode;

  return (
    <main className="min-h-screen bg-[#070F1E] px-4 pt-28 pb-16 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-14">
        <header className="border-b border-white/10 pb-8">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#00E5FF]">
            {countryName}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black">
            {dest.name} · {countryName}
          </h1>
          {dest.description && (
            <p className="mt-3 max-w-3xl text-sm text-slate-300">{dest.description}</p>
          )}
        </header>

        <section>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-black">
              Experiences in {dest.name} ({tours.length})
            </h2>
            <Link
              href={`/experiences?destination=${dest.slug}`}
              className="text-xs font-bold text-[#00E5FF] hover:underline"
            >
              View all in {dest.name} →
            </Link>
          </div>
          {tours.length === 0 ? (
            <p className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 text-sm text-slate-400">
              No experiences in {dest.name} yet.
            </p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {tours.map((t) => (
                <PublicTourCard key={t.id} tour={t as any} />
              ))}
            </div>
          )}
        </section>

        {staysEnabled && (
          <section>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-black">
                Stays &amp; Properties in {dest.name} ({stays.length})
              </h2>
              <Link
                href={`/stays?destination=${dest.slug}`}
                className="text-xs font-bold text-[#EAB308] hover:underline"
              >
                View all stays in {dest.name} →
              </Link>
            </div>
            {stays.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 text-sm text-slate-400">
                No stays in {dest.name} yet.
              </p>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {stays.map((stay) => {
                  const priceMinor =
                    stay.purpose === 'PROPERTY_FOR_SALE'
                      ? stay.salePriceMinor
                      : stay.purpose === 'LONG_TERM_RENTAL'
                        ? stay.monthlyPriceMinor
                        : stay.nightlyPriceMinor;
                  return (
                    <Link
                      key={stay.id}
                      href={`/stays/${stay.slug}`}
                      className="group relative flex h-[340px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/15 bg-[#0B1528] p-5 shadow-xl transition hover:-translate-y-1 hover:border-[#EAB308]/50"
                    >
                      <img
                        src={stay.coverImage || '/talago-hero-red-sea-desert.png'}
                        alt={stay.translations[0]?.title || stay.slug}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/55 to-black/25" />
                      <span className="relative z-10 self-start rounded-full bg-black/50 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#EAB308]">
                        {stay.propertyType}
                      </span>
                      <div className="relative z-10 space-y-1">
                        <p className="text-xs font-bold text-[#00E5FF]">{dest.name} · {countryName}</p>
                        <h3 className="text-lg font-black text-white">
                          {stay.translations[0]?.title || stay.slug}
                        </h3>
                        <p className="text-sm font-black text-white">
                          {priceMinor ? formatMinorMoney(priceMinor, stay.currency) : 'Enquire'}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
