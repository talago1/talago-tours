'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowUpDown, ChevronDown, Filter, Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

interface StaySearchHeaderProps {
  destinations: { name: string; slug: string }[];
  totalCount: number;
  filteredCount: number;
}

export default function StaySearchHeader({
  destinations,
  totalCount,
  filteredCount,
}: StaySearchHeaderProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const currentSearch = searchParams.get('q') || searchParams.get('search') || '';
  const [searchInput, setSearchInput] = useState(currentSearch);
  const [moreOpen, setMoreOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      if (key === 'q') params.delete('search');
      router.replace(`${pathname}${params.size ? `?${params.toString()}` : ''}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const activeRefinementCount = useMemo(
    () => ['propertyType', 'bedrooms', 'maxPrice', 'instant'].filter((k) => searchParams.get(k)).length,
    [searchParams],
  );

  const clearAll = useCallback(() => {
    setSearchInput('');
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  const selectClass =
    'h-12 min-w-0 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-sm text-slate-200 outline-none transition hover:border-white/25 focus:border-cyan-300/60';

  return (
    <section aria-label="Stay filters" className="rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(150px,.65fr)_minmax(160px,.7fr)_auto_auto] lg:items-center">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => {
              const value = event.target.value;
              setSearchInput(value);
              if (debounceRef.current) clearTimeout(debounceRef.current);
              debounceRef.current = setTimeout(() => updateParam('q', value.trim()), 250);
            }}
            placeholder="Search hotels, villas, apartments, cities..."
            className="h-12 w-full rounded-lg border border-white/10 bg-[#070F1E] py-3 pl-11 pr-10 text-sm text-white outline-none transition focus:border-cyan-300/60"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                updateParam('q', '');
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <select
          aria-label="Destination"
          value={searchParams.get('destination') || ''}
          onChange={(event) => updateParam('destination', event.target.value)}
          className={selectClass}
        >
          <option value="" className="bg-[#0B1528]">All destinations</option>
          {destinations.map((d) => (
            <option key={d.slug} value={d.slug} className="bg-[#0B1528]">
              {d.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Purpose"
          value={searchParams.get('purpose') || ''}
          onChange={(event) => updateParam('purpose', event.target.value)}
          className={selectClass}
        >
          <option value="" className="bg-[#0B1528]">All stay types</option>
          <option value="SHORT_TERM_STAY" className="bg-[#0B1528]">Short-Term Stays</option>
          <option value="LONG_TERM_RENTAL" className="bg-[#0B1528]">Long-Term Rentals</option>
          <option value="PROPERTY_FOR_SALE" className="bg-[#0B1528]">Properties for Sale</option>
        </select>

        <button
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          className="relative inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-white/10 px-4 text-sm font-semibold text-slate-200 hover:border-cyan-300/40 hover:text-cyan-100"
        >
          <Filter className="h-4 w-4" /> More filters
          {activeRefinementCount > 0 && (
            <span className="rounded-full bg-cyan-300 px-1.5 text-xs font-bold text-slate-950">
              {activeRefinementCount}
            </span>
          )}
          <ChevronDown className={`h-4 w-4 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
        </button>

        <label className="relative">
          <span className="sr-only">Sort stays</span>
          <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <select
            value={searchParams.get('sort') || ''}
            onChange={(event) => updateParam('sort', event.target.value)}
            className={`${selectClass} pl-9`}
          >
            <option value="" className="bg-[#0B1528]">Recommended</option>
            <option value="price_asc" className="bg-[#0B1528]">Price: low to high</option>
            <option value="price_desc" className="bg-[#0B1528]">Price: high to low</option>
            <option value="guests_desc" className="bg-[#0B1528]">Largest capacity</option>
          </select>
        </label>
      </div>

      {moreOpen && (
        <div className="mt-3 grid gap-3 border-t border-white/10 pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Property category"
            value={searchParams.get('propertyType') || ''}
            onChange={(e) => updateParam('propertyType', e.target.value)}
            className={selectClass}
          >
            <option value="" className="bg-[#0B1528]">All property categories</option>
            <option value="HOTEL" className="bg-[#0B1528]">Hotel / Resort</option>
            <option value="VILLA" className="bg-[#0B1528]">Villa</option>
            <option value="APARTMENT" className="bg-[#0B1528]">Apartment</option>
            <option value="CHALET" className="bg-[#0B1528]">Chalet</option>
            <option value="STUDIO" className="bg-[#0B1528]">Studio</option>
            <option value="HOLIDAY_HOME" className="bg-[#0B1528]">Holiday Home</option>
          </select>

          <select
            aria-label="Minimum bedrooms"
            value={searchParams.get('bedrooms') || ''}
            onChange={(e) => updateParam('bedrooms', e.target.value)}
            className={selectClass}
          >
            <option value="" className="bg-[#0B1528]">Any bedrooms</option>
            <option value="1" className="bg-[#0B1528]">1+ Bedroom</option>
            <option value="2" className="bg-[#0B1528]">2+ Bedrooms</option>
            <option value="3" className="bg-[#0B1528]">3+ Bedrooms</option>
            <option value="4" className="bg-[#0B1528]">4+ Bedrooms</option>
          </select>

          <select
            aria-label="Booking type"
            value={searchParams.get('instant') || ''}
            onChange={(e) => updateParam('instant', e.target.value)}
            className={selectClass}
          >
            <option value="" className="bg-[#0B1528]">Any confirmation</option>
            <option value="1" className="bg-[#0B1528]">Instant Book only</option>
          </select>

          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#070F1E] px-3 text-xs text-slate-300">
            <span>
              Showing <strong className="text-white">{filteredCount}</strong> of {totalCount}
            </span>
            {(searchParams.toString().length > 0) && (
              <button
                type="button"
                onClick={clearAll}
                className="font-bold text-[#00E5FF] hover:underline"
              >
                Reset all
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
