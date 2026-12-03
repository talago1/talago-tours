'use client';

import { useState, useMemo } from 'react';
import { Compass, Building2, Car, Sparkles, LayoutGrid } from 'lucide-react';
import PublicTourCard, { type PublicTourCardData } from '@/components/tours/PublicTourCard';

export type VerticalFilter = 'ALL' | 'EXPERIENCE' | 'STAY' | 'TRANSFER' | 'SERVICE';

export interface DestinationListingItem extends PublicTourCardData {
  vertical: 'EXPERIENCE' | 'STAY' | 'TRANSFER' | 'SERVICE';
}

const VERTICAL_TABS: {
  key: VerticalFilter;
  label: string;
  icon: typeof Compass;
}[] = [
  { key: 'ALL', label: 'All', icon: LayoutGrid },
  { key: 'EXPERIENCE', label: 'Experiences & Tours', icon: Compass },
  { key: 'STAY', label: 'Stays & Villas', icon: Building2 },
  { key: 'TRANSFER', label: 'Transfers & Rides', icon: Car },
  { key: 'SERVICE', label: 'Local Services', icon: Sparkles },
];

export default function DestinationHubClient({
  listings,
  destinationName,
}: {
  listings: DestinationListingItem[];
  destinationName: string;
}) {
  const [activeVertical, setActiveVertical] = useState<VerticalFilter>('ALL');

  const counts = useMemo(() => {
    const map: Record<VerticalFilter, number> = {
      ALL: listings.length,
      EXPERIENCE: 0,
      STAY: 0,
      TRANSFER: 0,
      SERVICE: 0,
    };
    for (const item of listings) {
      map[item.vertical] = (map[item.vertical] || 0) + 1;
    }
    return map;
  }, [listings]);

  const filtered = useMemo(() => {
    if (activeVertical === 'ALL') return listings;
    return listings.filter((item) => item.vertical === activeVertical);
  }, [listings, activeVertical]);

  return (
    <div className="space-y-8">
      {/* Vertical Tabs */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-2 snap-x snap-mandatory">
        {VERTICAL_TABS.map((tab) => {
          const Icon = tab.icon;
          const count = counts[tab.key];
          const isActive = activeVertical === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveVertical(tab.key)}
              className={`snap-start shrink-0 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition-all ${
                isActive
                  ? 'bg-[#00E5FF] text-[#070F1E] shadow-lg shadow-[#00E5FF]/20'
                  : 'border border-white/10 bg-[#0B1528] text-slate-300 hover:border-[#00E5FF]/40 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                  isActive ? 'bg-[#070F1E]/20 text-[#070F1E]' : 'bg-white/10 text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Listings Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-12 text-center">
          <Compass className="mx-auto h-10 w-10 text-[#00E5FF]/50" />
          <h3 className="mt-4 text-lg font-black text-white">
            No {activeVertical === 'ALL' ? 'listings' : activeVertical.toLowerCase() + 's'} in {destinationName} yet
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Suppliers and local hosts can publish listings here anytime.
          </p>
          {activeVertical !== 'ALL' && (
            <button
              type="button"
              onClick={() => setActiveVertical('ALL')}
              className="mt-5 rounded-full bg-[#00E5FF] px-5 py-2 text-xs font-black uppercase tracking-wider text-[#070F1E]"
            >
              View All in {destinationName}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item, idx) => (
            <PublicTourCard key={item.id} tour={item} priority={idx < 2} />
          ))}
        </div>
      )}
    </div>
  );
}
