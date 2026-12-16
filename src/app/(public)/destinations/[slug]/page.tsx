import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { formatMinorMoney } from '@/core/money/money';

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
  MV: 'Maldives',
  JP: 'Japan',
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

export default async function DestinationSlugPage({
  params,
}: {
  params: { slug: string };
}) {
  const dest = await prisma.destination.findUnique({
    where: { slug: params.slug },
    include: {
      cityRef: { include: { country: true } },
    },
  });

  if (!dest) {
    notFound();
  }

  const [expEnabled, staysEnabled, experiences, stays] = await Promise.all([
    isFeatureEnabled('domain.experiences'),
    isFeatureEnabled('domain.stays'),
    prisma.experience.findMany({
      where: {
        destinationId: dest.id,
        approvalStatus: 'PUBLISHED',
        archivedAt: null,
      },
      orderBy: { publishedAt: 'desc' },
      take: 24,
      include: {
        translations: { where: { locale: 'en' }, take: 1 },
      },
    }),
    prisma.stayProperty.findMany({
      where: {
        destinationId: dest.id,
        approvalStatus: 'PUBLISHED',
        archivedAt: null,
      },
      orderBy: { publishedAt: 'desc' },
      take: 12,
      include: {
        translations: { where: { locale: 'en' }, take: 1 },
      },
    }),
  ]);

  const countryName =
    dest.cityRef?.country?.name || COUNTRY_NAMES[dest.countryCode] || dest.countryCode;

  return (
    <main className="min-h-screen bg-[#070F1E] px-4 py-12 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-12">
        <header className="border-b border-white/10 pb-8">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#00E5FF]">
            {countryName}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black">{dest.name}</h1>
          {dest.description && (
            <p className="mt-3 max-w-3xl text-sm text-slate-300">{dest.description}</p>
          )}
        </header>

        {expEnabled && (
          <section>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-black">
                Experiences in {dest.name} ({experiences.length})
              </h2>
              <Link
                href={`/experiences?destination=${dest.slug}`}
                className="text-xs font-bold text-[#00E5FF] hover:underline"
              >
                View all experiences →
              </Link>
            </div>
            {experiences.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 text-sm text-slate-400">
                No published experiences in {dest.name} yet.
              </p>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {experiences.map((exp) => (
                  <Link
                    key={exp.id}
                    href={`/experiences/${exp.slug}`}
                    className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0B1528] transition hover:border-[#00E5FF]/50"
                  >
                    <div className="aspect-[16/10] w-full bg-[#0F1E36]">
                      {exp.coverImage && (
                        <img
                          src={exp.coverImage}
                          alt={exp.translations[0]?.title || exp.slug}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="p-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#00E5FF]">
                        {dest.name} · {countryName}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-white">
                        {exp.translations[0]?.title || exp.slug}
                      </h3>
                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-sm">
                        <span className="text-xs text-slate-400">
                          {Math.round(exp.durationMinutes / 60)}h
                        </span>
                        <span className="font-bold text-white">
                          {formatMinorMoney(exp.basePriceMinor, exp.currency)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {staysEnabled && (
          <section>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-black">
                Stays &amp; Properties in {dest.name} ({stays.length})
              </h2>
              <Link
                href="/stays"
                className="text-xs font-bold text-[#EAB308] hover:underline"
              >
                View all stays →
              </Link>
            </div>
            {stays.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 text-sm text-slate-400">
                No published stays in {dest.name} yet.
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
                      className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0B1528] transition hover:border-[#EAB308]/50"
                    >
                      <div className="aspect-[16/10] w-full bg-[#0F1E36]">
                        {stay.coverImage && (
                          <img
                            src={stay.coverImage}
                            alt={stay.translations[0]?.title || stay.slug}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="p-5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#EAB308]">
                          {stay.propertyType} · {dest.name}, {countryName}
                        </p>
                        <h3 className="mt-1 text-base font-bold text-white">
                          {stay.translations[0]?.title || stay.slug}
                        </h3>
                        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-sm">
                          <span className="text-xs text-slate-400">
                            {stay.bedrooms} bd · {stay.maxGuests} guests
                          </span>
                          <span className="font-bold text-white">
                            {priceMinor ? formatMinorMoney(priceMinor, stay.currency) : 'Enquire'}
                          </span>
                        </div>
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
