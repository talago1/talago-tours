'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Globe2, MapPin, Search, Compass, ArrowRight, Sparkles } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedDestinationName } from '@/utils/destinationTranslations';

export interface DirectoryDestination {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  countryCode: string;
  continent: string | null;
  region: string | null;
  city: string | null;
  translations: Record<string, { name?: string; description?: string }>;
  totalListings: number;
  verticalCounts: Record<string, number>;
}

const CONTINENT_FALLBACK_LABELS: Record<string, string> = {
  AF: 'Africa',
  EU: 'Europe',
  AS: 'Asia',
  ME: 'Middle East',
  NA: 'North America',
  SA: 'South America',
  OC: 'Oceania',
};

export default function DestinationsDirectoryClient({
  destinations,
}: {
  destinations: DirectoryDestination[];
}) {
  const { language } = useLanguage();
  const [search, setSearch] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [failedImgs, setFailedImgs] = useState<Set<string>>(() => new Set());

  const regions = useMemo(() => {
    const set = new Set<string>();
    destinations.forEach((d) => {
      const label = d.continent || CONTINENT_FALLBACK_LABELS[d.countryCode] || d.countryCode;
      if (label) set.add(label);
    });
    return Array.from(set).sort();
  }, [destinations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations.filter((d) => {
      const regionLabel = d.continent || CONTINENT_FALLBACK_LABELS[d.countryCode] || d.countryCode;
      if (selectedRegion !== 'ALL' && regionLabel !== selectedRegion) return false;
      if (!q) return true;
      const localName = getLocalizedDestinationName(d.slug, language, d.name).toLowerCase();
      return (
        d.name.toLowerCase().includes(q) ||
        localName.includes(q) ||
        (d.city || '').toLowerCase().includes(q) ||
        (d.region || '').toLowerCase().includes(q) ||
        d.countryCode.toLowerCase().includes(q)
      );
    });
  }, [destinations, search, selectedRegion, language]);

  return (
    <div className="space-y-8">
      {/* Search & Region Filter Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#0B1528] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cities, countries, or regions..."
            className="w-full rounded-xl border border-white/10 bg-[#070F1E] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-[#00E5FF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedRegion('ALL')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              selectedRegion === 'ALL'
                ? 'bg-[#00E5FF] text-[#070F1E] shadow-md shadow-[#00E5FF]/20'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
            }`}
          >
            All Destinations ({destinations.length})
          </button>
          {regions.map((reg) => (
            <button
              key={reg}
              type="button"
              onClick={() => setSelectedRegion(reg)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                selectedRegion === reg
                  ? 'bg-[#00E5FF] text-[#070F1E] shadow-md shadow-[#00E5FF]/20'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {reg}
            </button>
          ))}
        </div>
      </div>

      {/* Destinations Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-12 text-center">
          <Globe2 className="mx-auto h-10 w-10 text-[#00E5FF]/60" />
          <h3 className="mt-4 text-lg font-black text-white">No destinations matched your filter</h3>
          <p className="mt-1 text-sm text-slate-400">Try clearing your search or exploring all regions.</p>
          <button
            type="button"
            onClick={() => { setSearch(''); setSelectedRegion('ALL'); }}
            className="mt-5 rounded-full bg-[#00E5FF] px-5 py-2 text-xs font-black uppercase tracking-wider text-[#070F1E]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((dest) => {
            const localName =
              dest.translations?.[language]?.name ||
              getLocalizedDestinationName(dest.slug, language, dest.name);
            const localDesc =
              dest.translations?.[language]?.description ||
              dest.description ||
              `Explore curated experiences, stays, transfers, and local services in ${localName}.`;
            const showImage = Boolean(dest.imageUrl && !failedImgs.has(dest.id));

            return (
              <Link
                key={dest.id}
                href={`/destinations/${dest.slug}`}
                className="group relative flex flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-white/[0.05] via-[#0B1528] to-[#070F1E] shadow-xl shadow-black/40 transition-all duration-300 hover:-translate-y-1.5 hover:border-[#00E5FF]/40 hover:shadow-[#00E5FF]/10"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#111F38]">
                  {showImage ? (
                    <Image
                      src={dest.imageUrl!}
                      alt={localName}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      unoptimized={dest.imageUrl!.startsWith('/uploads/')}
                      onError={() => setFailedImgs((prev) => new Set(prev).add(dest.id))}
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#00E5FF]/15 via-[#0B1528] to-[#FFD700]/10">
                      <Compass className="h-12 w-12 text-[#00E5FF]/40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/25 to-transparent" />

                  <div className="absolute left-4 top-4 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#070F1E]/80 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#00E5FF] backdrop-blur-md">
                      <MapPin className="h-3 w-3" />
                      {dest.countryCode}
                    </span>
                    {dest.continent && (
                      <span className="rounded-full border border-white/10 bg-[#070F1E]/75 px-2.5 py-1 text-[10px] font-bold text-slate-300 backdrop-blur-md">
                        {dest.continent}
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
                    <h2 className="text-2xl font-black tracking-tight text-white">
                      {localName}
                    </h2>
                    <span className="shrink-0 rounded-full border border-[#FFD700]/30 bg-[#070F1E]/85 px-3 py-1 text-xs font-bold text-[#FFD700] backdrop-blur-md">
                      {dest.totalListings} {dest.totalListings === 1 ? 'Listing' : 'Listings'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <p className="line-clamp-2 text-sm leading-relaxed text-slate-400">
                    {localDesc}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs font-bold">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <Sparkles className="h-3.5 w-3.5 text-[#FFD700]" />
                      {dest.region || dest.city || 'Global Hub'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#00E5FF] transition-transform group-hover:translate-x-1">
                      Explore Hub
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
