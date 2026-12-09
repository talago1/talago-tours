'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Calendar, Users, SlidersHorizontal, Search } from 'lucide-react';
import PublicTourCard, { type PublicTourCardData } from '@/components/tours/PublicTourCard';

interface StaysCatalogViewProps {
  stays: PublicTourCardData[];
  destinations: { name: string; slug: string }[];
  initialFilters: {
    destination?: string;
    search?: string;
    checkIn?: string;
    checkOut?: string;
    guests?: string;
    stayType?: string;
    maxPrice?: string;
    rooms?: string;
    amenity?: string;
  };
}

const STAY_TYPES = ['Hotel', 'Villa', 'Apartment', 'Studio', 'Resort'];
const AMENITIES = ['Wi-Fi', 'Pool', 'Parking', 'Air Conditioning', 'Kitchen'];

export default function StaysCatalogView({
  stays,
  destinations,
  initialFilters,
}: StaysCatalogViewProps) {
  const router = useRouter();
  const [destination, setDestination] = useState(initialFilters.destination || '');
  const [search, setSearch] = useState(initialFilters.search || '');
  const [checkIn, setCheckIn] = useState(initialFilters.checkIn || '');
  const [checkOut, setCheckOut] = useState(initialFilters.checkOut || '');
  const [guests, setGuests] = useState(initialFilters.guests || '2');
  const [stayType, setStayType] = useState(initialFilters.stayType || '');
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice || '');
  const [rooms, setRooms] = useState(initialFilters.rooms || '');
  const [amenity, setAmenity] = useState(initialFilters.amenity || '');

  function applyFilters(overrides?: Partial<Record<string, string>>) {
    const params = new URLSearchParams();
    const state = {
      destination,
      search,
      checkIn,
      checkOut,
      guests,
      stayType,
      maxPrice,
      rooms,
      amenity,
      ...overrides,
    };
    Object.entries(state).forEach(([k, v]) => {
      if (v && v.trim()) params.set(k, v.trim());
    });
    const qs = params.toString();
    router.push(qs ? `/stays?${qs}` : '/stays');
  }

  return (
    <main className="min-h-screen bg-[#070F1E] text-[#F8FAFC]">
      {/* Stays Hero & Search */}
      <section className="border-b border-white/10 bg-[#0B1528]/70 pb-12 pt-24 lg:pt-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#00E5FF]/25 bg-[#00E5FF]/10 px-4 py-1.5 text-xs font-black uppercase tracking-[0.24em] text-[#00E5FF]">
            <Building2 className="h-3.5 w-3.5" />
            Stays
          </div>
          <h1 className="max-w-3xl text-4xl font-black tracking-tight text-white sm:text-6xl">
            Stays &amp; Accommodations
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-400">
            Discover and book hotels, villas, apartments, and stays worldwide.
          </p>

          {/* Airbnb / Booking-style Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilters();
            }}
            className="mt-8 grid grid-cols-1 gap-3 rounded-2xl border border-white/15 bg-[#070F1E]/90 p-3 shadow-2xl sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <Search className="h-4 w-4 shrink-0 text-[#00E5FF]" />
              {destinations.length > 0 ? (
                <select
                  name="destination"
                  aria-label="Destination"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full bg-transparent text-sm text-white outline-none"
                >
                  <option value="" className="bg-[#0B1528]">All destinations</option>
                  {destinations.map((d) => (
                    <option key={d.slug} value={d.slug} className="bg-[#0B1528]">
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  name="search"
                  aria-label="Destination"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Where are you going?"
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
                />
              )}
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <Calendar className="h-4 w-4 shrink-0 text-[#00E5FF]" />
              <input
                type="date"
                name="checkIn"
                aria-label="Check-in date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full bg-transparent text-sm text-white outline-none [color-scheme:dark]"
              />
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <Calendar className="h-4 w-4 shrink-0 text-[#00E5FF]" />
              <input
                type="date"
                name="checkOut"
                aria-label="Check-out date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full bg-transparent text-sm text-white outline-none [color-scheme:dark]"
              />
            </label>

            <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <Users className="h-4 w-4 shrink-0 text-[#00E5FF]" />
              <input
                type="number"
                name="guests"
                aria-label="Guests"
                min={1}
                max={30}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                placeholder="Guests"
                className="w-full bg-transparent text-sm text-white outline-none"
              />
            </label>

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#00E5FF] px-6 py-2.5 text-sm font-black text-[#070F1E] transition hover:bg-[#38BDF8]"
            >
              Search Stays
            </button>
          </form>

          {/* Stay-specific Filters */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters:
            </span>
            <select
              name="stayType"
              aria-label="Property type"
              value={stayType}
              onChange={(e) => {
                setStayType(e.target.value);
                applyFilters({ stayType: e.target.value });
              }}
              className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-semibold text-slate-200 outline-none"
            >
              <option value="">All Property Types</option>
              {STAY_TYPES.map((t) => (
                <option key={t} value={t.toLowerCase()}>
                  {t}
                </option>
              ))}
            </select>

            <select
              name="rooms"
              aria-label="Rooms"
              value={rooms}
              onChange={(e) => {
                setRooms(e.target.value);
                applyFilters({ rooms: e.target.value });
              }}
              className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-semibold text-slate-200 outline-none"
            >
              <option value="">Any Rooms</option>
              <option value="1">1+ Bedroom</option>
              <option value="2">2+ Bedrooms</option>
              <option value="3">3+ Bedrooms</option>
              <option value="4">4+ Bedrooms</option>
            </select>

            <select
              name="maxPrice"
              aria-label="Max nightly price"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                applyFilters({ maxPrice: e.target.value });
              }}
              className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-semibold text-slate-200 outline-none"
            >
              <option value="">Any Price / Night</option>
              <option value="100">Up to 100</option>
              <option value="250">Up to 250</option>
              <option value="500">Up to 500</option>
            </select>

            <select
              name="amenity"
              aria-label="Amenity"
              value={amenity}
              onChange={(e) => {
                setAmenity(e.target.value);
                applyFilters({ amenity: e.target.value });
              }}
              className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-semibold text-slate-200 outline-none"
            >
              <option value="">All Amenities</option>
              {AMENITIES.map((a) => (
                <option key={a} value={a.toLowerCase()}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Results or Honest Stays Empty State */}
      <section className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 lg:px-10 lg:pb-28">
        {stays.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[2rem] border border-white/10 bg-white/[0.02] px-6 py-24 text-center">
            <Building2 className="mb-4 h-12 w-12 text-slate-600" />
            <h2 className="text-2xl font-black text-white">No stays yet</h2>
            <p className="mt-2 max-w-md text-sm text-slate-400">
              New stays and accommodations will appear here once published. Adjust your dates or filters to search again.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {stays.map((stay) => (
              <PublicTourCard key={stay.id} tour={stay} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
