'use client';

import { useCallback, useRef, useState } from 'react';
import { ArrowUpDown, Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

interface DestinationSearchHeaderProps {
  countries: { code: string; label: string }[];
  regions: string[];
  totalCount: number;
  filteredCount: number;
}

export default function DestinationSearchHeader({
  countries,
  regions,
  totalCount,
  filteredCount,
}: DestinationSearchHeaderProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const currentSearch = searchParams.get('q') || '';
  const [searchInput, setSearchInput] = useState(currentSearch);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      router.replace(`${pathname}${params.size ? `?${params.toString()}` : ''}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const selectClass =
    'h-12 min-w-0 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-sm text-slate-200 outline-none transition hover:border-white/25 focus:border-cyan-300/60';

  return (
    <section aria-label="Destination filters" className="rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(150px,.65fr)_minmax(160px,.7fr)_auto] lg:items-center">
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
            placeholder="Search cities, islands, countries..."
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
          aria-label="Country"
          value={searchParams.get('country') || ''}
          onChange={(e) => updateParam('country', e.target.value)}
          className={selectClass}
        >
          <option value="" className="bg-[#0B1528]">All countries ({totalCount})</option>
          {countries.map((c) => (
            <option key={c.code} value={c.code} className="bg-[#0B1528]">
              {c.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Continent or Region"
          value={searchParams.get('region') || ''}
          onChange={(e) => updateParam('region', e.target.value)}
          className={selectClass}
        >
          <option value="" className="bg-[#0B1528]">All continents / regions</option>
          {regions.map((r) => (
            <option key={r} value={r} className="bg-[#0B1528]">
              {r}
            </option>
          ))}
        </select>

        <label className="relative">
          <span className="sr-only">Sort destinations</span>
          <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <select
            value={searchParams.get('sort') || ''}
            onChange={(e) => updateParam('sort', e.target.value)}
            className={`${selectClass} pl-9`}
          >
            <option value="" className="bg-[#0B1528]">Popular ({filteredCount})</option>
            <option value="name_asc" className="bg-[#0B1528]">Name: A to Z</option>
            <option value="experiences_desc" className="bg-[#0B1528]">Most Experiences</option>
            <option value="stays_desc" className="bg-[#0B1528]">Most Stays</option>
          </select>
        </label>
      </div>
    </section>
  );
}
