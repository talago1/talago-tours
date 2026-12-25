'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { ArrowUpDown, ChevronDown, Filter, Search, X } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';

interface TourSearchHeaderProps {
  destinations: { name: string; slug: string }[];
  totalCount: number;
  filteredCount: number;
}

/** One catalog filter system: primary controls stay visible, refinements do not. */
export default function TourSearchHeader({ destinations, totalCount, filteredCount }: TourSearchHeaderProps) {
  const { dict } = useLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const currentSearch = searchParams.get('search') || '';
  const [searchInput, setSearchInput] = useState(currentSearch);
  const [moreOpen, setMoreOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const updateParam = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.replace(`${pathname}${params.size ? `?${params.toString()}` : ''}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const activeRefinementCount = useMemo(
    () => ['duration', 'rating', 'maxPrice', 'pickup'].filter((key) => searchParams.get(key)).length,
    [searchParams],
  );

  const clearAll = useCallback(() => {
    setSearchInput('');
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  const selectClass = 'h-12 min-w-0 rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none transition hover:border-ocean/50 focus:border-ocean focus:ring-2 focus:ring-ocean/15';

  return (
    <section aria-label="Tour filters" className="talago-surface rounded-2xl p-3 sm:p-4">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(150px,.65fr)_minmax(160px,.7fr)_auto_auto] lg:items-center">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => {
              const value = event.target.value;
              setSearchInput(value);
              if (debounceRef.current) clearTimeout(debounceRef.current);
              debounceRef.current = setTimeout(() => updateParam('search', value.trim()), 250);
            }}
            placeholder={dict.catalog.searchPlaceholder}
            className="h-12 w-full rounded-xl border border-line bg-elevated py-3 ps-11 pe-10 text-sm text-ink placeholder:text-ink-muted outline-none transition focus:border-ocean focus:bg-surface focus:ring-2 focus:ring-ocean/15"
          />
          {searchInput && (
            <button type="button" onClick={() => { setSearchInput(''); updateParam('search', ''); }} aria-label="Clear search" className="absolute end-3 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <select aria-label="Destination" value={searchParams.get('destination') || ''} onChange={(event) => updateParam('destination', event.target.value)} className={selectClass}>
          <option value="" className="bg-surface text-ink">{dict.catalog.destinationsLabel || 'All destinations'}</option>
          {destinations.map((destination) => <option key={destination.slug} value={destination.slug} className="bg-surface text-ink">{destination.name}</option>)}
        </select>

        <select aria-label="Experience type" value={searchParams.get('type') || ''} onChange={(event) => updateParam('type', event.target.value)} className={selectClass}>
          {[
            { value: '', label: dict.catalog.categoriesLabel || 'All experiences' },
            { value: 'SNORKELING', label: dict.catalog.sea || 'Snorkeling & sea' },
            { value: 'SAFARI', label: dict.catalog.safari || 'Safari & desert' },
            { value: 'CULTURAL', label: dict.catalog.cultural || 'Culture & history' },
            { value: 'SPA', label: dict.catalog.spa || 'Wellness' },
          ].map((category) => <option key={category.value || 'all'} value={category.value} className="bg-surface text-ink">{category.label}</option>)}
        </select>

        <button type="button" onClick={() => setMoreOpen((open) => !open)} className="relative inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink hover:border-ocean/50 hover:text-ocean">
          <Filter className="h-4 w-4" /> {dict.catalog.moreFilters || 'More filters'}
          {activeRefinementCount > 0 && <span className="rounded-full bg-ocean px-1.5 text-xs font-bold text-white">{activeRefinementCount}</span>}
          <ChevronDown className={`h-4 w-4 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
        </button>

        <label className="relative">
          <span className="sr-only">Sort tours</span>
          <ArrowUpDown className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
          <select value={searchParams.get('sort') || ''} onChange={(event) => updateParam('sort', event.target.value)} className={`${selectClass} ps-9`}>
            <option value="" className="bg-surface text-ink">{dict.catalog.sortDefault}</option>
            <option value="popular" className="bg-surface text-ink">{dict.catalog.bestSeller || 'Best Sellers'}</option>
            <option value="rating_desc" className="bg-surface text-ink">{dict.catalog.topRated || 'Top Rated'}</option>
            <option value="price_asc" className="bg-surface text-ink">{dict.catalog.priceLowHigh || 'Price: low to high'}</option>
            <option value="price_desc" className="bg-surface text-ink">{dict.catalog.priceHighLow || 'Price: high to low'}</option>
          </select>
        </label>
      </div>

      {moreOpen && (
        <div className="mt-3 grid gap-3 border-t border-line pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <select aria-label="Duration" value={searchParams.get('duration') || ''} onChange={(event) => updateParam('duration', event.target.value)} className={selectClass}>
            <option value="" className="bg-surface text-ink">{dict.catalog.anyDuration || 'Any duration'}</option>
            <option value="quick" className="bg-surface text-ink">{dict.catalog.durationQuick || 'Up to 2 hours'}</option>
            <option value="half" className="bg-surface text-ink">{dict.catalog.durationHalf || '2 to 4 hours'}</option>
            <option value="extended" className="bg-surface text-ink">{dict.catalog.durationExtended || '4 to 8 hours'}</option>
            <option value="fullday" className="bg-surface text-ink">{dict.catalog.durationFullDay || 'Full day'}</option>
          </select>
          <select aria-label="Price" value={searchParams.get('maxPrice') || ''} onChange={(event) => updateParam('maxPrice', event.target.value)} className={selectClass}>
            <option value="" className="bg-surface text-ink">{dict.catalog.anyPrice || 'Any price'}</option>
            <option value="50" className="bg-surface text-ink">{dict.catalog.priceUpTo50 || 'Up to $50'}</option>
            <option value="100" className="bg-surface text-ink">{dict.catalog.priceUpTo100 || 'Up to $100'}</option>
            <option value="200" className="bg-surface text-ink">{dict.catalog.priceUpTo200 || 'Up to $200'}</option>
          </select>
          <select aria-label="Rating" value={searchParams.get('rating') || ''} onChange={(event) => updateParam('rating', event.target.value)} className={selectClass}>
            <option value="" className="bg-surface text-ink">{dict.catalog.anyRating || 'Any rating'}</option>
            <option value="4.5" className="bg-surface text-ink">{dict.catalog.rating45 || '4.5 and above'}</option>
            <option value="4" className="bg-surface text-ink">{dict.catalog.rating40 || '4.0 and above'}</option>
          </select>
          <label className="flex h-12 items-center gap-3 rounded-xl border border-line bg-surface px-3 text-sm text-ink">
            <input type="checkbox" checked={searchParams.get('pickup') === 'true'} onChange={(event) => updateParam('pickup', event.target.checked ? 'true' : '')} className="h-4 w-4 rounded border-line accent-[var(--brand-ocean)]" />
            {dict.catalog.hotelPickup || 'Hotel pickup included'}
          </label>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-sm text-ink-muted">
        <span>{currentSearch || searchParams.get('destination') || searchParams.get('type') || activeRefinementCount ? dict.catalog.showingXofY.replace('{count}', String(filteredCount)).replace('{total}', String(totalCount)) : dict.catalog.xAvailable.replace('{total}', String(totalCount))}</span>
        {(currentSearch || searchParams.get('destination') || searchParams.get('type') || searchParams.get('sort') || activeRefinementCount > 0) && <button type="button" onClick={clearAll} className="font-semibold text-ocean hover:opacity-80">{dict.catalog.clearAllFilters || dict.catalog.clearAll || 'Clear all'}</button>}
      </div>
    </section>
  );
}

