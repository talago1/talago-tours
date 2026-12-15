import Link from 'next/link';

export default function DomainSplitSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-6 md:grid-cols-2">
        <Link
          href="/experiences"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition hover:border-sky-500 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
              Tours & Activities
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              EXPLORE EXPERIENCES
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Curated tours, excursions, water adventures, cultural journeys, and private local experiences.
            </p>
          </div>
          <span className="mt-6 inline-flex items-center text-sm font-semibold text-sky-600 group-hover:underline dark:text-sky-400">
            Browse Experiences →
          </span>
        </Link>

        <Link
          href="/stays"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition hover:border-sky-500 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              Accommodation & Properties
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              FIND A STAY
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Apartments, villas, hotels, short-term stays, long-term rentals, and properties for sale.
            </p>
          </div>
          <span className="mt-6 inline-flex items-center text-sm font-semibold text-sky-600 group-hover:underline dark:text-sky-400">
            Browse Stays & Properties →
          </span>
        </Link>
      </div>
    </section>
  );
}
