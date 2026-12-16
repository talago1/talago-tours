import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedStayBySlug, isStaysModuleEnabled } from '@/domains/stays/stayService';
import StayBookingWidget from '@/domains/stays/components/StayBookingWidget';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const stay = await getPublishedStayBySlug(params.slug);
  if (!stay) return { title: 'Property Not Found | TALAGO' };
  return {
    title: stay.localized?.seoTitle || `${stay.localized?.title || stay.slug} | TALAGO`,
    description: stay.localized?.seoDescription || stay.localized?.summary || undefined,
    alternates: { canonical: `/stays/${stay.slug}` },
  };
}

export default async function StayDetailPage({ params }: { params: { slug: string } }) {
  if (!(await isStaysModuleEnabled())) notFound();
  const stay = await getPublishedStayBySlug(params.slug);
  if (!stay) notFound();

  return (
    <main className="min-h-screen bg-[#070F1E] px-4 pt-28 pb-16 text-white sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#EAB308]">
              {stay.propertyType} · {stay.purpose.replaceAll('_', ' ')}
            </p>
            <h1 className="mt-1 text-3xl font-black">{stay.localized?.title || stay.slug}</h1>
            <p className="mt-1 text-sm text-slate-400">
              {stay.bedrooms} Bedrooms · {stay.bathrooms} Bathrooms · {stay.beds} Beds · Max {stay.maxGuests} Guests
            </p>
          </div>

          <div className="overflow-hidden rounded-3xl border border-white/10">
            <img
              src={stay.coverImage || '/talago-hero-red-sea-desert.png'}
              alt={stay.localized?.title || stay.slug}
              className="aspect-[16/9] w-full object-cover"
            />
          </div>

          {stay.localized?.description && (
            <section className="rounded-2xl border border-white/10 bg-[#0B1528] p-6">
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
                {stay.localized.description}
              </p>
            </section>
          )}

          {stay.amenities.length > 0 && (
            <section className="rounded-2xl border border-white/10 bg-[#0B1528] p-6">
              <h2 className="text-base font-black">Amenities</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {stay.amenities.map((a, i) => (
                  <span key={i} className="rounded-full border border-white/15 bg-[#070F1E] px-3 py-1 text-xs text-slate-200">
                    {a}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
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
