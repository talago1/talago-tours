'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  MapPin,
  BedDouble,
  Bath,
  Users,
  ShieldCheck,
  Clock,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  CheckCircle2,
  Sparkles,
  X,
  CalendarDays,
  Building2,
  Utensils,
} from 'lucide-react';
import { formatMinorMoney } from '@/core/money/money';
import StayBookingWidget from '@/domains/stays/components/StayBookingWidget';

export interface StayDetailUnit {
  id: string;
  name: string;
  maxGuests: number;
  maxAdults?: number;
  maxChildren?: number;
  quantity: number;
  roomCategory?: string | null;
  roomSizeSqm?: number | null;
  bedConfig?: unknown;
  mealPlan?: string | null;
  amenities?: string[];
  photos?: string[];
  nightlyPriceMinor: string | null;
  monthlyPriceMinor: string | null;
}

export interface StayDetailsClientProps {
  stay: {
    id: string;
    slug: string;
    purpose: 'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE';
    propertyType: string;
    city: string | null;
    countryCode: string;
    currency: string;
    bedrooms: number;
    bathrooms: number;
    beds: number;
    maxGuests: number;
    areaSqm: number | null;
    checkInTime: string;
    checkOutTime: string;
    instantConfirm: boolean;
    amenities: string[];
    safetyFeatures: string[];
    houseRules: string[];
    cancellationPolicyText: string | null;
    nightlyPriceMinor: string | null;
    monthlyPriceMinor: string | null;
    salePriceMinor: string | null;
    images: string[];
    title: string;
    description: string;
    destination?: { name: string; slug: string } | null;
    units: StayDetailUnit[];
  };
}

function StayHeroSlider({
  images,
  title,
  locationLabel,
  destinationSlug,
  propertyType,
}: {
  images: string[];
  title: string;
  locationLabel: string;
  destinationSlug?: string;
  propertyType: string;
}) {
  const [current, setCurrent] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startInterval = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (images.length <= 1 || lightboxOpen) return;
    intervalRef.current = setInterval(() => setCurrent((c) => (c + 1) % images.length), 5000);
  }, [images.length, lightboxOpen]);

  useEffect(() => {
    startInterval();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [startInterval]);

  const goTo = (i: number) => {
    setCurrent(i);
    startInterval();
  };

  return (
    <section className="relative overflow-hidden">
      <div
        className="group relative h-[50vh] cursor-pointer md:h-[70vh] bg-gradient-to-br from-[#0D213F] via-[#0B1528] to-[#070F1E]"
        onTouchStart={(e) => setTouchStartX(e.targetTouches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchStartX === null || images.length <= 1) return;
          const diff = touchStartX - e.changedTouches[0].clientX;
          if (diff > 45) goTo((current + 1) % images.length);
          if (diff < -45) goTo((current - 1 + images.length) % images.length);
          setTouchStartX(null);
        }}
        onClick={() => {
          if (images.length > 0) {
            setLightboxIndex(current);
            setLightboxOpen(true);
          }
        }}
      >
        {images.length >= 3 ? (
          <>
            {/* Mobile Swipeable View */}
            <img
              src={images[current]}
              alt={title}
              className="h-full w-full object-cover object-center transition-transform duration-700 md:hidden"
            />
            {/* Desktop Airbnb-Style 5-Tile Photo Mosaic */}
            <div className="hidden md:grid h-full w-full grid-cols-4 grid-rows-2 gap-2 p-2 bg-[#070F1E]">
              <div
                className="col-span-2 row-span-2 relative overflow-hidden rounded-l-2xl"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(0);
                  setLightboxOpen(true);
                }}
              >
                <img src={images[0]} alt={title} className="h-full w-full object-cover hover:scale-105 transition-transform duration-500" />
              </div>
              {images.slice(1, 5).map((imgUrl, idx) => (
                <div
                  key={idx}
                  className={`relative overflow-hidden ${idx === 1 ? 'rounded-tr-2xl' : ''} ${idx === 3 ? 'rounded-br-2xl' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex(idx + 1);
                    setLightboxOpen(true);
                  }}
                >
                  <img src={imgUrl} alt={`${title} ${idx + 2}`} className="h-full w-full object-cover hover:scale-105 transition-transform duration-500" />
                </div>
              ))}
            </div>
          </>
        ) : images[current] ? (
          <img
            src={images[current]}
            alt={title}
            className="h-full w-full object-cover object-center transition-transform duration-700"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Building2 className="h-20 w-20 text-[#00E5FF]/20" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/35 to-black/25" />

        {/* Top Breadcrumb + Badge */}
        <div
          className="absolute left-5 top-6 z-20 flex flex-wrap items-center gap-2 lg:left-10"
          onClick={(e) => e.stopPropagation()}
        >
          <Link
            href="/stays"
            className="rounded-full border border-white/15 bg-[#070F1E]/75 backdrop-blur-md px-3.5 py-1.5 text-xs font-bold text-slate-200 hover:border-[#00E5FF] hover:text-[#00E5FF]"
          >
            Stays
          </Link>
          {destinationSlug && locationLabel && (
            <Link
              href={`/stays?destination=${destinationSlug}`}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#070F1E]/75 backdrop-blur-md px-3.5 py-1.5 text-xs font-bold text-[#00E5FF]"
            >
              <MapPin className="h-3 w-3" />
              {locationLabel}
            </Link>
          )}
          <span className="rounded-full border border-[#FFD700]/40 bg-[#070F1E]/80 backdrop-blur-md px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-[#FFD700]">
            {propertyType.replaceAll('_', ' ')}
          </span>
        </div>

        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation();
                goTo((current - 1 + images.length) % images.length);
              }}
              className="absolute left-4 top-1/2 z-20 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#070F1E]/70 text-white backdrop-blur-md hover:border-[#00E5FF]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation();
                goTo((current + 1) % images.length);
              }}
              className="absolute right-4 top-1/2 z-20 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#070F1E]/70 text-white backdrop-blur-md hover:border-[#00E5FF]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/95 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-6 top-6 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={images[lightboxIndex] || '/talago-hero-red-sea-desert.png'}
            alt={title}
            className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}

export default function StayDetailsClient({ stay }: StayDetailsClientProps) {
  const locationLabel = [stay.city || stay.destination?.name, stay.countryCode].filter(Boolean).join(' · ');
  const [selectedUnitId, setSelectedUnitId] = useState<string>(stay.units[0]?.id || '');

  const handleSelectRoom = (id: string) => {
    setSelectedUnitId(id);
    document.getElementById('booking-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#070F1E] text-white">
      <StayHeroSlider
        images={stay.images}
        title={stay.title}
        locationLabel={locationLabel}
        destinationSlug={stay.destination?.slug}
        propertyType={stay.propertyType}
      />

      {/* Centered max-w-4xl container overlapping hero exactly like TourDetailsClient */}
      <div className="mx-auto max-w-4xl px-5 pb-20 lg:px-10">
        <div className="relative z-10 mt-6 lg:-mt-28">
          {/* Title & Meta */}
          <div className="mb-8">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 rounded-full border border-[#FFD700]/30 bg-[#FFD700]/10 px-3 py-1 text-xs font-bold text-[#FFD700]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{stay.purpose.replaceAll('_', ' ')}</span>
              </div>
              {locationLabel && (
                <span className="flex items-center gap-1.5 text-sm text-slate-300">
                  <MapPin className="h-4 w-4 text-[#00E5FF]" />
                  {locationLabel}
                </span>
              )}
              <span className="text-slate-600">·</span>
              <span className="flex items-center gap-1.5 text-sm text-slate-300">
                <Users className="h-4 w-4 text-[#FFD700]" />
                Up to {stay.maxGuests} Guests
              </span>
            </div>
            <h1 className="text-4xl font-black tracking-tight text-white lg:text-5xl">{stay.title}</h1>
            {stay.description && (
              <p className="mt-4 max-w-3xl whitespace-pre-line text-base leading-8 text-slate-300">
                {stay.description}
              </p>
            )}
          </div>

          {/* Key Property Details Matrix matching TourDetailsClient */}
          <div className="mb-10 rounded-3xl border border-white/10 bg-[#0B1528]/80 p-6 shadow-2xl backdrop-blur-xl sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-[0.22em] text-[#00E5FF] flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                Key Property Details
              </h3>
              <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-bold text-slate-400">
                Instant Overview
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00E5FF]/10 text-[#00E5FF]">
                  <BedDouble className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sleeping</h4>
                  <p className="mt-0.5 text-xs font-bold text-white">
                    {stay.bedrooms} Bedrooms · {stay.beds} Beds
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00E5FF]/10 text-[#00E5FF]">
                  <Bath className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Bathrooms &amp; Space</h4>
                  <p className="mt-0.5 text-xs font-bold text-white">
                    {stay.bathrooms} Bathrooms{stay.areaSqm ? ` · ${stay.areaSqm} m²` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Confirmation</h4>
                  <p className="mt-0.5 text-xs font-bold text-emerald-400">
                    {stay.instantConfirm ? 'Instant Confirmation' : 'Verified Host Approval'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFD700]/10 text-[#FFD700]">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Check-in / Out</h4>
                  <p className="mt-0.5 text-xs font-bold text-white">
                    {stay.checkInTime} / {stay.checkOutTime}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.02] p-4 sm:col-span-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-300">
                  <Maximize2 className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cancellation</h4>
                  <p className="mt-0.5 text-xs font-bold text-white">
                    {stay.cancellationPolicyText || 'Standard flexible cancellation'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Room Categories / Units (Interactive Selection Cards BEFORE Booking) */}
          {stay.units.length > 0 && stay.purpose !== 'PROPERTY_FOR_SALE' && (
            <section className="mb-10 rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#FFD700]">
                  Choose Your Space
                </p>
                <h2 className="text-xl font-black text-white mt-1">
                  {stay.propertyType === 'HOTEL' ? 'Available Room Categories' : 'Units & Accommodation Options'}
                </h2>
              </div>
              <div className="space-y-4">
                {stay.units.map((u) => {
                  const isSelected = selectedUnitId === u.id;
                  const unitMinor = stay.purpose === 'LONG_TERM_RENTAL' ? u.monthlyPriceMinor : u.nightlyPriceMinor;
                  const unitPriceText = unitMinor
                    ? `${formatMinorMoney(BigInt(unitMinor), stay.currency)} ${stay.purpose === 'LONG_TERM_RENTAL' ? '/mo' : '/night'}`
                    : 'Base Rate';
                  const unitPhoto = u.photos?.[0];

                  return (
                    <div
                      key={u.id}
                      className={`rounded-2xl border p-4 transition-all flex flex-col md:flex-row gap-4 ${
                        isSelected
                          ? 'border-[#00E5FF] bg-[#00E5FF]/[0.06] shadow-lg shadow-[#00E5FF]/10'
                          : 'border-white/10 bg-[#070F1E] hover:border-white/25'
                      }`}
                    >
                      <div className="h-36 md:h-auto md:w-48 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0D213F] to-[#070F1E] flex items-center justify-center">
                        {unitPhoto ? (
                          <img src={unitPhoto} alt={u.name} className="h-full w-full object-cover" />
                        ) : (
                          <BedDouble className="h-10 w-10 text-[#00E5FF]/35" />
                        )}
                      </div>

                      <div className="flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-lg font-black text-white">{u.name}</h3>
                              {u.roomCategory && (
                                <span className="rounded-md bg-[#FFD700]/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#FFD700]">
                                  {u.roomCategory}
                                </span>
                              )}
                              {u.mealPlan && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#00E5FF]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#00E5FF]">
                                  <Utensils className="h-3 w-3" />
                                  {u.mealPlan.replaceAll('_', ' ')}
                                </span>
                              )}
                            </div>
                            <span className="text-base font-black text-[#00E5FF]">{unitPriceText}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                            <span>Up to {u.maxGuests} guests</span>
                            {u.roomSizeSqm ? <span>· {u.roomSizeSqm} m²</span> : null}
                            {typeof u.bedConfig === 'string' && u.bedConfig ? <span>· {u.bedConfig}</span> : null}
                            <span className="text-emerald-400 font-semibold">· {u.quantity} available</span>
                          </div>

                          {Array.isArray(u.amenities) && u.amenities.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {u.amenities.slice(0, 5).map((am, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-300"
                                >
                                  {am}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleSelectRoom(u.id)}
                            className={`rounded-xl px-4 py-2 text-xs font-black transition-all ${
                              isSelected
                                ? 'bg-[#00E5FF] text-[#070F1E]'
                                : 'border border-[#00E5FF]/40 bg-[#00E5FF]/10 text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#070F1E]'
                            }`}
                          >
                            {isSelected ? 'Selected ✓' : 'Select This Option'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Inline Booking Section matching TourDetailsClient #booking-section */}
          <section
            id="booking-section"
            aria-label="Stay Booking"
            className="my-12 scroll-mt-24 rounded-3xl border border-[#00E5FF]/20 bg-gradient-to-b from-[#0D1B35]/95 to-[#081224]/95 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8"
          >
            <div className="mb-6 flex items-center gap-2 border-b border-white/10 pb-4">
              <CalendarDays className="h-6 w-6 text-[#00E5FF]" />
              <h2 className="text-2xl font-black text-white">
                {stay.purpose === 'PROPERTY_FOR_SALE' ? 'Request Viewing or Enquiry' : 'Select Dates & Reserve'}
              </h2>
            </div>
            <StayBookingWidget
              stayId={stay.id}
              staySlug={stay.slug}
              purpose={stay.purpose}
              currency={stay.currency}
              nightlyPriceMinor={stay.nightlyPriceMinor}
              monthlyPriceMinor={stay.monthlyPriceMinor}
              salePriceMinor={stay.salePriceMinor}
              units={stay.units}
              selectedUnitId={selectedUnitId}
              onSelectUnit={setSelectedUnitId}
            />
          </section>

          {/* Amenities & Safety */}
          {(stay.amenities.length > 0 || stay.safetyFeatures.length > 0) && (
            <section className="mb-10 rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-5">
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

          {/* House Rules */}
          {stay.houseRules.length > 0 && (
            <section className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-3">
              <h2 className="text-xl font-black text-white">House Rules</h2>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc list-inside">
                {stay.houseRules.map((rule, i) => (
                  <li key={i}>{rule}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
