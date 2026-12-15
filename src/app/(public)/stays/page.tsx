import type { Metadata } from 'next';
import Link from 'next/link';
import { StayPropertyType, StayPurpose } from '@prisma/client';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { listPublishedStays } from '@/domains/stays/stayService';
import { formatMinorMoney } from '@/core/money/money';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Stays & Property Marketplace | TALAGO',
  description:
    'Find short-term stays, long-term rentals, apartments, villas, and properties for sale on TALAGO.',
  alternates: { canonical: '/stays' },
};

export default async function StaysPage({
  searchParams,
}: {
  searchParams?: { q?: string; purpose?: string; propertyType?: string; guests?: string };
}) {
  const enabled = await isFeatureEnabled('domain.stays');
  if (!enabled) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Stays & Properties are currently unavailable
        </h1>
      </main>
    );
  }

  const stays = await listPublishedStays({
    query: searchParams?.q,
    purpose: (searchParams?.purpose as StayPurpose) || undefined,
    propertyType: (searchParams?.propertyType as StayPropertyType) || undefined,
    guests: searchParams?.guests ? Number(searchParams.guests) : undefined,
  });

  const activePurpose = searchParams?.purpose || '';

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-5 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
              TALAGO Stays & Properties
            </p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
              Find a Stay or Property
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Short-term stays, long-term rentals, and properties for sale.
            </p>
          </div>

          <form method="GET" action="/stays" className="flex w-full max-w-lg gap-2">
            <input
              type="search"
              name="q"
              defaultValue={searchParams?.q || ''}
              placeholder="Search destination or property..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              type="number"
              name="guests"
              min={1}
              defaultValue={searchParams?.guests || ''}
              placeholder="Guests"
              className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              Search
            </button>
          </form>
        </div>

        <nav className="flex flex-wrap gap-2">
          {[
            { label: 'All Stays', value: '' },
            { label: 'Short-Term Stays', value: 'SHORT_TERM_STAY' },
            { label: 'Long-Term Rentals', value: 'LONG_TERM_RENTAL' },
            { label: 'Properties for Sale', value: 'PROPERTY_FOR_SALE' },
          ].map((tab) => (
            <Link
              key={tab.label}
              href={tab.value ? `/stays?purpose=${tab.value}` : '/stays'}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activePurpose === tab.value
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-300 text-slate-700 hover:border-sky-400 dark:border-slate-700 dark:text-slate-200'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </header>

      {stays.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center dark:border-slate-800 dark:bg-slate-900/50">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            No stays yet
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Approved apartments, villas, rentals, and properties will appear here once published.
          </p>
        </section>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {stays.map((stay) => {
            const displayMinor =
              stay.purpose === 'PROPERTY_FOR_SALE'
                ? stay.salePriceMinor
                : stay.purpose === 'LONG_TERM_RENTAL'
                  ? stay.monthlyPriceMinor || stay.nightlyPriceMinor
                  : stay.nightlyPriceMinor;
            const unitLabel =
              stay.purpose === 'PROPERTY_FOR_SALE'
                ? 'Sale'
                : stay.purpose === 'LONG_TERM_RENTAL'
                  ? '/ month'
                  : '/ night';

            return (
              <Link
                key={stay.id}
                href={`/stays/${stay.slug}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-sky-400 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="aspect-[16/10] w-full bg-slate-100 dark:bg-slate-800">
                  {stay.coverImage && (
                    <img
                      src={stay.coverImage}
                      alt={stay.localized?.title || stay.slug}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  )}
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium uppercase tracking-wider text-sky-600 dark:text-sky-400">
                    {stay.propertyType} · {stay.destination?.name || stay.city?.name || stay.purpose}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {stay.localized?.title || stay.slug}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {stay.bedrooms} bd · {stay.bathrooms} ba · Up to {stay.maxGuests} guests
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
                    <span className="text-xs text-slate-500 dark:text-slate-400">{unitLabel}</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {displayMinor ? formatMinorMoney(BigInt(displayMinor), stay.currency) : 'Enquire'}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
