import type { Metadata } from 'next';
import Link from 'next/link';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { listPublishedExperiences } from '@/domains/experiences/experienceService';
import { formatMinorMoney } from '@/core/money/money';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Experiences | TALAGO',
  description: 'Discover curated tours, excursions, activities, and local experiences on TALAGO.',
  alternates: { canonical: '/experiences' },
};

export default async function ExperiencesPage({
  searchParams,
}: {
  searchParams?: { q?: string; category?: string; destination?: string };
}) {
  const enabled = await isFeatureEnabled('domain.experiences');
  if (!enabled) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Experiences are currently unavailable
        </h1>
      </main>
    );
  }

  const experiences = await listPublishedExperiences({
    query: searchParams?.q,
    category: searchParams?.category,
    destinationSlug: searchParams?.destination,
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
            TALAGO Experiences
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
            Explore Experiences
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Tours, excursions, cultural activities, and private experiences.
          </p>
        </div>

        <form method="GET" action="/experiences" className="flex w-full max-w-md gap-2">
          <input
            type="search"
            name="q"
            defaultValue={searchParams?.q || ''}
            placeholder="Search experiences..."
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Search
          </button>
        </form>
      </header>

      {experiences.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center dark:border-slate-800 dark:bg-slate-900/50">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            No published experiences yet
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Experiences will appear here as soon as they are approved and published.
          </p>
        </section>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {experiences.map((exp) => (
            <Link
              key={exp.id}
              href={`/experiences/${exp.slug}`}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-sky-400 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="aspect-[16/10] w-full bg-slate-100 dark:bg-slate-800">
                {exp.coverImage && (
                  <img
                    src={exp.coverImage}
                    alt={exp.localized?.title || exp.slug}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
              </div>
              <div className="p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  {exp.destination?.name || exp.city?.name || exp.category}
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {exp.localized?.title || exp.slug}
                </h2>
                {exp.localized?.summary && (
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                    {exp.localized.summary}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">
                    {Math.round(exp.durationMinutes / 60)}h
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatMinorMoney(BigInt(exp.basePriceMinor), exp.currency)}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
