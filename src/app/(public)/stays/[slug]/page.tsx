import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  MapPin,
  BedDouble,
  Bath,
  Users,
  ShieldCheck,
  Clock,
  ChevronRight,
  Maximize2,
  CheckCircle2,
} from 'lucide-react';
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

  const title = stay.localized?.title || stay.slug;
  const cover = stay.coverImage || '/talago-hero-red-sea-desert.png';
  const gallery = (stay.galleryImages?.length ? stay.galleryImages : [cover]).slice(0, 6);
  const locationLabel = [stay.city || stay.destination?.name, stay.countryCode].filter(Boolean).join(' · ');

  return (
    <main className="min-h-screen bg-[#070F1E] text-white pb-20">
      {/* Full-Width Cover Hero matching /experiences/[slug] */}
      <section className="relative h-[46vh] min-h-[360px] max-h-[520px] w-full overflow-hidden border-b border-white/10">
        <img
          src={cover}
          alt={title}
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/55 to-black/30" />

        <div className="absolute inset-x-0 bottom-0 z-10 mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          {/* Breadcrumbs */}
          <nav className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Link href="/" className="hover:text-[#00E5FF]">Home</Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
            <Link href="/stays" className="hover:text-[#00E5FF]">Stays</Link>
            {stay.destination && (
              <>
                <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                <Link href={`/destinations/${stay.destination.slug}`} className="hover:text-[#00E5FF]">
                  {stay.destination.name}
                </Link>
              </>
            )}
          </nav>

          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="rounded-full border border-[#FFD700]/40 bg-[#FFD700]/15 backdrop-blur-md px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[#FFD700]">
              {stay.propertyType.replaceAll('_', ' ')}
            </span>
            <span className="rounded-full border border-[#00E5FF]/40 bg-[#00E5FF]/15 backdrop-blur-md px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[#00E5FF]">
              {stay.purpose.replaceAll('_', ' ')}
            </span>
            {locationLabel && (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#070F1E]/75 backdrop-blur-md px-3 py-1 text-xs font-semibold text-slate-200">
                <MapPin className="h-3.5 w-3.5 text-[#00E5FF]" />
                {locationLabel}
              </span>
            )}
          </div>

          <h1 className="max-w-4xl text-3xl font-black tracking-tight text-white sm:text-5xl">
            {title}
          </h1>
        </div>
      </section>

      {/* Main 2-Column Content matching /experiences/[slug] */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Left Content Column */}
          <div className="space-y-8 lg:col-span-2">
            {/* At-a-Glance Specs Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-4 flex items-center gap-3">
                <BedDouble className="h-5 w-5 text-[#00E5FF]" />
                <div>
                  <div className="text-xs text-slate-400">Bedrooms</div>
                  <div className="text-sm font-black text-white">{stay.bedrooms}</div>
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-4 flex items-center gap-3">
                <Bath className="h-5 w-5 text-[#00E5FF]" />
                <div>
                  <div className="text-xs text-slate-400">Bathrooms</div>
                  <div className="text-sm font-black text-white">{stay.bathrooms}</div>
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-4 flex items-center gap-3">
                <Users className="h-5 w-5 text-[#FFD700]" />
                <div>
                  <div className="text-xs text-slate-400">Max Guests</div>
                  <div className="text-sm font-black text-white">{stay.maxGuests}</div>
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-4 flex items-center gap-3">
                <Maximize2 className="h-5 w-5 text-[#FFD700]" />
                <div>
                  <div className="text-xs text-slate-400">Space</div>
                  <div className="text-sm font-black text-white">{stay.areaSqm ? `${stay.areaSqm} m²` : `${stay.beds} Beds`}</div>
                </div>
              </div>
            </div>

            {/* Thumbnail Gallery */}
            {gallery.length > 1 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {gallery.map((imgUrl, idx) => (
                  <div key={idx} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0B1528] aspect-[16/10]">
                    <img src={imgUrl} alt={`${title} photo ${idx + 1}`} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            )}

            {/* Overview */}
            {stay.localized?.description && (
              <section className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-3">
                <h2 className="text-xl font-black text-white">About this Property</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300 sm:text-base">
                  {stay.localized.description}
                </p>
              </section>
            )}

            {/* Room Categories / Units (for Hotels & Multi-Unit Stays) */}
            {stay.units.length > 0 && stay.purpose !== 'PROPERTY_FOR_SALE' && (
              <section className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-black text-white">
                  {stay.propertyType === 'HOTEL' ? 'Available Room Categories' : 'Units & Accommodation'}
                </h2>
                <div className="space-y-3">
                  {stay.units.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-2xl border border-white/10 bg-[#070F1E] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-white">{u.name}</h3>
                          {u.roomCategory && (
                            <span className="rounded-md bg-[#FFD700]/15 px-2 py-0.5 text-[10px] font-bold text-[#FFD700]">
                              {u.roomCategory}
                            </span>
                          )}
                          {u.mealPlan && (
                            <span className="rounded-md bg-[#00E5FF]/15 px-2 py-0.5 text-[10px] font-bold text-[#00E5FF]">
                              {u.mealPlan.replaceAll('_', ' ')}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">
                          Up to {u.maxGuests} guests
                          {u.roomSizeSqm ? ` · ${u.roomSizeSqm} m²` : ''}
                          {typeof u.bedConfig === 'string' && u.bedConfig ? ` · ${u.bedConfig}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-emerald-400">
                        {u.quantity} {u.quantity === 1 ? 'Unit' : 'Units'} Available
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Amenities & Safety */}
            {(stay.amenities.length > 0 || stay.safetyFeatures.length > 0) && (
              <section className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-5">
                <h2 className="text-xl font-black text-white">Amenities &amp; Safety</h2>
                {stay.amenities.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {stay.amenities.map((a, i) => (
                      <div key={i} className="flex items-center gap-2.5 text-sm text-slate-200">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00E5FF]" />
                        <span>{a}</span>
                      </div>
                    ))}
                  </div>
                )}
                {stay.safetyFeatures.length > 0 && (
                  <div className="pt-4 border-t border-white/10">
                    <h3 className="text-xs font-black uppercase tracking-wider text-[#FFD700] mb-3">
                      Safety &amp; Security
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {stay.safetyFeatures.map((s, i) => (
                        <div key={i} className="flex items-center gap-2.5 text-sm text-slate-300">
                          <ShieldCheck className="h-4 w-4 shrink-0 text-[#FFD700]" />
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* House Rules & Cancellation Policy */}
            <section className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-black text-white">Check-in, Rules &amp; Cancellation</h2>
              <div className="flex flex-wrap gap-6 text-sm text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#00E5FF]" />
                  Check-in: <strong className="text-white">{stay.checkInTime}</strong>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#FFD700]" />
                  Check-out: <strong className="text-white">{stay.checkOutTime}</strong>
                </span>
              </div>
              {stay.houseRules.length > 0 && (
                <ul className="space-y-1.5 text-sm text-slate-300 list-disc list-inside">
                  {stay.houseRules.map((rule, i) => (
                    <li key={i}>{rule}</li>
                  ))}
                </ul>
              )}
              {stay.cancellationPolicyText && (
                <p className="rounded-xl border border-white/10 bg-[#070F1E] p-4 text-xs text-slate-300">
                  {stay.cancellationPolicyText}
                </p>
              )}
            </section>
          </div>

          {/* Sticky Booking / Enquiry Card */}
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
      </div>
    </main>
  );
}
