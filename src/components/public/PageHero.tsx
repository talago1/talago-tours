'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Search, Sparkles } from 'lucide-react';
import GlobeHeroCanvas from '@/components/landing/GlobeHeroCanvas';

export interface PageHeroProps {
  badge?: string;
  title: string;
  description?: string;
  searchAction?: string;
  searchPlaceholder?: string;
  initialQuery?: string;
  searchParamName?: string;
  totalLabel?: string;
  banners?: {
    heroBackgroundMode?: 'image' | 'globe' | 'video' | 'slides';
    globeBackdropMode?: 'dark' | 'image';
    heroBackground?: string;
    heroBackgroundMobile?: string;
    heroOverlayOpacity?: number;
    showHeroBackground?: boolean;
    globeAutoRotate?: boolean;
    globeRotationSpeed?: number;
    globeArcCount?: number;
    globeDotColor?: string;
    globeArcColor?: string;
  };
}

export default function PageHero({
  badge,
  title,
  description,
  searchAction = '/experiences',
  searchPlaceholder = 'Search destinations, tours, hotels, villas...',
  initialQuery = '',
  searchParamName = 'search',
  totalLabel,
  banners = {},
}: PageHeroProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [imgError, setImgError] = useState(false);

  const mode = banners.heroBackgroundMode || 'image';
  const globeBackdrop = banners.globeBackdropMode || 'dark';
  const overlayOpacity = banners.heroOverlayOpacity ?? 40;
  const showBg = banners.showHeroBackground !== false;
  const bgSrc = banners.heroBackground || '/talago-hero-red-sea-desert.png';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push(searchAction);
      return;
    }
    const url = `${searchAction}?${encodeURIComponent(searchParamName)}=${encodeURIComponent(trimmed)}`;
    router.push(url);
  };

  return (
    <section className="relative overflow-hidden bg-[#070F1E] pt-16 pb-12 sm:pt-20 sm:pb-14 border-b border-white/10">
      {/* Shared Background Layer matching Homepage Hero */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {showBg && (mode !== 'globe' || globeBackdrop === 'image') && !imgError && (
          <Image
            src={bgSrc}
            alt={title}
            fill
            priority
            unoptimized={bgSrc.startsWith('http')}
            sizes="100vw"
            className="object-cover object-center scale-105"
            onError={() => setImgError(true)}
          />
        )}

        {showBg && overlayOpacity > 0 && (
          <div
            className="absolute inset-0 bg-[#070F1E]"
            style={{ opacity: Math.min(Math.max(overlayOpacity, 0), 95) / 100 }}
          />
        )}

        {showBg && mode === 'globe' && (
          <div className="absolute inset-0 z-10 min-h-[260px]">
            <GlobeHeroCanvas
              autoRotate={banners.globeAutoRotate ?? true}
              rotationSpeed={banners.globeRotationSpeed ?? 0.6}
              arcCount={banners.globeArcCount ?? 10}
              dotColor={banners.globeDotColor || '#00E5FF'}
              arcColor={banners.globeArcColor || '#EAB308'}
            />
          </div>
        )}
      </div>

      {/* Foreground Content + Glassmorphic Global Search */}
      <div className="relative z-20 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          {badge && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00E5FF]/30 bg-[#00E5FF]/10 backdrop-blur-md px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-[#00E5FF]">
              <Sparkles className="h-3.5 w-3.5" />
              {badge}
            </span>
          )}
          {totalLabel && (
            <span className="rounded-full border border-white/15 bg-white/5 backdrop-blur-md px-3 py-1 text-xs font-bold text-slate-300">
              {totalLabel}
            </span>
          )}
        </div>

        <h1 className="max-w-3xl text-3xl font-black tracking-tight text-white sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
            {description}
          </p>
        )}

        {/* Simple Glassmorphic Global Search Bar */}
        <form onSubmit={handleSubmit} className="mt-7 max-w-2xl">
          <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 p-1.5 backdrop-blur-xl shadow-2xl shadow-black/40 focus-within:border-[#00E5FF]/60 transition-colors">
            <Search className="ml-3 h-5 w-5 shrink-0 text-[#00E5FF]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent px-2 py-2.5 text-sm text-white placeholder-slate-300 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#0099FF] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#070F1E] hover:opacity-95 transition-opacity"
            >
              Search
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
