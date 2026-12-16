import Link from 'next/link';

export default function DomainSplitSection({
  staysEnabled = true,
  experiencesEnabled = true,
}: {
  staysEnabled?: boolean;
  experiencesEnabled?: boolean;
}) {
  if (!experiencesEnabled && !staysEnabled) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className={`grid gap-6 ${experiencesEnabled && staysEnabled ? 'md:grid-cols-2' : 'grid-cols-1'}`}>
        {experiencesEnabled && (
          <Link
            href="/experiences"
            className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B1528] p-8 shadow-sm transition hover:border-[#00E5FF]"
          >
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-[#00E5FF]">
                Tours &amp; Activities
              </p>
              <h2 className="mt-2 text-2xl font-black text-white">
                EXPLORE EXPERIENCES
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Curated tours, excursions, transfers, water adventures, cultural journeys, and private local experiences.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center text-sm font-bold text-[#00E5FF] group-hover:underline">
              Browse Experiences →
            </span>
          </Link>
        )}

        {staysEnabled && (
          <Link
            href="/stays"
            className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0B1528] p-8 shadow-sm transition hover:border-[#EAB308]"
          >
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-[#EAB308]">
                Accommodation &amp; Properties
              </p>
              <h2 className="mt-2 text-2xl font-black text-white">
                FIND A STAY
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Apartments, villas, hotels, short-term stays, long-term rentals, and properties for sale.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center text-sm font-bold text-[#EAB308] group-hover:underline">
              Browse Stays &amp; Properties →
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}
