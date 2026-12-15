import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedStayBySlug } from '@/domains/stays/stayService';
import StayBookingWidget from '@/domains/stays/components/StayBookingWidget';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const stay = await getPublishedStayBySlug(params.slug);
  if (!stay) return { title: 'Property Not Found | TALAGO' };
  return {
    title: stay.localized?.seoTitle || `${stay.localized?.title || stay.slug} | TALAGO`,
    description: stay.localized?.seoDescription || stay.localized?.summary || undefined,
    alternates: { canonical: `/stays/${stay.slug}` },
  };
}

export default async function StayDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const stay = await getPublishedStayBySlug(params.slug);
  if (!stay) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
              {stay.propertyType} · {stay.purpose.replaceAll('_', ' ')}
            </p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
              {stay.localized?.title || stay.slug}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {stay.bedrooms} Bedrooms · {stay.bathrooms} Bathrooms · {stay.beds} Beds · Max {stay.maxGuests} Guests
            </p>
          </div>

          {stay.coverImage && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
              <img
                src={stay.coverImage}
                alt={stay.localized?.title || stay.slug}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          )}

          {stay.localized?.description && (
            <section className="prose max-w-none dark:prose-invert">
              <p className="whitespace-pre-line text-slate-700 dark:text-slate-300">
                {stay.localized.description}
              </p>
            </section>
          )}

          {stay.amenities.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Amenities</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {stay.amenities.map((a, i) => (
                  <span
                    key={i}
                    className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <StayBookingWidget
            stayId={stay.id}
            staySlug={stay.slug}
            purpose={stay.purpose}
            currency={stay.currency}
            nightlyPriceMinor={stay.nightlyPriceMinor}
            monthlyPriceMinor={stay.monthlyPriceMinor}
            salePriceMinor={stay.salePriceMinor}
            units={stay.units}
          />
        </aside>
      </div>
    </main>
  );
}
