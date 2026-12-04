'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, Columns2, LayoutGrid, Map as MapIcon } from 'lucide-react';
import PublicTourCard, { type PublicTourCardData } from '@/components/tours/PublicTourCard';
import type { MappableTour } from '@/components/tours/CatalogMapView';
import { useLanguage } from '@/context/LanguageContext';
import ToursEmptyState from './ToursEmptyState';

const CatalogMapView = dynamic(() => import('@/components/tours/CatalogMapView'), { ssr: false });

const PAGE_SIZE = 12;

export default function ToursGrid({ tours }: { tours: MappableTour[] }) {
  const { dict } = useLanguage();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [viewMode, setViewMode] = useState<'grid' | 'split' | 'map'>('grid');

  // A new filter result set should start from the top again.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [tours]);

  if (tours.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        <ToursEmptyState />
      </div>
    );
  }

  const visible = tours.slice(0, visibleCount);
  const remaining = tours.length - visibleCount;

  return (
    <>
      <div className="mb-5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setViewMode('grid')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            viewMode === 'grid'
              ? 'bg-[#00E5FF] text-[#070F1E]'
              : 'border border-white/10 bg-[#0B1528] text-slate-300 hover:text-white'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          Grid
        </button>
        <button
          type="button"
          onClick={() => setViewMode('split')}
          className={`hidden lg:inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            viewMode === 'split'
              ? 'bg-[#00E5FF] text-[#070F1E]'
              : 'border border-white/10 bg-[#0B1528] text-slate-300 hover:text-white'
          }`}
        >
          <Columns2 className="h-3.5 w-3.5" />
          Split View
        </button>
        <button
          type="button"
          onClick={() => setViewMode('map')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            viewMode === 'map'
              ? 'bg-[#00E5FF] text-[#070F1E]'
              : 'border border-white/10 bg-[#0B1528] text-slate-300 hover:text-white'
          }`}
        >
          <MapIcon className="h-3.5 w-3.5" />
          Map View
        </button>
      </div>

      {viewMode === 'map' ? (
        <CatalogMapView tours={tours} />
      ) : viewMode === 'split' ? (
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-6 items-start">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {visible.map((tour, index) => (
              <PublicTourCard key={tour.id} tour={tour as PublicTourCardData} priority={index === 0} />
            ))}
          </div>
          <div className="sticky top-24">
            <CatalogMapView tours={tours} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {visible.map((tour, index) => (
            <PublicTourCard key={tour.id} tour={tour as PublicTourCardData} priority={index === 0} />
          ))}
        </div>
      )}

      {remaining > 0 && (
        <div className="mt-12 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="inline-flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/5 px-8 py-4 text-xs font-black uppercase tracking-[0.18em] text-white backdrop-blur-md transition-all duration-300 hover:scale-[1.03] hover:border-[#00E5FF]/40 hover:bg-[#00E5FF]/10 hover:text-[#00E5FF]"
          >
            <span>{dict.catalog.showMore}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-xs text-slate-500">
            {dict.catalog.showingXofY.replace('{count}', String(visible.length)).replace('{total}', String(tours.length))}
          </p>
        </div>
      )}
    </>
  );
}
