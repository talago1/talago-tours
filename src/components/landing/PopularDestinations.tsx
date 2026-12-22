'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { isSupabaseStorageImage } from '@/utils/imageOptimization';
import { getLocalizedDestinationName } from '@/utils/destinationTranslations';

const COUNTRY_NAMES: Record<string, string> = {
  EG: 'Egypt',
  TR: 'Turkey',
  AE: 'UAE',
  SA: 'Saudi Arabia',
  GR: 'Greece',
  FR: 'France',
  IT: 'Italy',
  ES: 'Spain',
};

interface DestinationData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  countryCode?: string;
  translations?: unknown;
  _count: { tours: number; stayProperties?: number };
}

interface PopularDestinationsProps {
  destinations: DestinationData[];
  staysEnabled?: boolean;
}

function getGradient(index: number): string {
  const gradients = [
    'from-[#0EA5E9] via-[#0284C7] to-[#0C4A6E]',
    'from-[#EAB308] via-[#D97706] to-[#78350F]',
    'from-[#06B6D4] via-[#0891B2] to-[#164E63]',
    'from-[#8B5CF6] via-[#7C3AED] to-[#4C1D95]',
    'from-[#F43F5E] via-[#E11D48] to-[#881337]',
    'from-[#10B981] via-[#059669] to-[#065F46]',
  ];
  return gradients[index % gradients.length];
}

export default function PopularDestinations({ destinations, staysEnabled = true }: PopularDestinationsProps) {
  const { dict, language } = useLanguage();
  const trackRef = useRef<HTMLDivElement>(null);

  if (destinations.length === 0) return null;

  const scrollByAmount = (dir: -1 | 1) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  return (
    <section className="bg-slate-50 px-4 py-8 dark:bg-[#070F1E] sm:px-6 sm:py-12 lg:px-8 lg:py-14">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-black uppercase tracking-[0.25em] text-amber-600 dark:text-[#EAB308]">
              {dict.navbar.destinations}
            </p>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl lg:text-4xl">
              {(dict.catalog as any).popularDestinations || 'Popular Destinations'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              {(dict.catalog as any).popularDestinationsSubtitle ||
                'Explore iconic destinations and top-rated experiences worldwide.'}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              aria-label="Scroll destinations left"
              onClick={() => scrollByAmount(-1)}
              className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:bg-sky-50 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:border-[#00E5FF]/40 dark:hover:bg-[#00E5FF]/10 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Scroll destinations right"
              onClick={() => scrollByAmount(1)}
              className="hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:bg-sky-50 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:border-[#00E5FF]/40 dark:hover:bg-[#00E5FF]/10 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <Link
              href="/destinations"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-black text-white transition-all duration-300 hover:scale-[1.02] hover:border-[#EAB308]/40 hover:bg-[#EAB308]/10 hover:text-[#EAB308]"
            >
              {dict.catalog.viewAllDestinations}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Horizontal scrollbar-free snap carousel across all viewports */}
        <div
          ref={trackRef}
          className="flex gap-4 overflow-x-auto pb-2 pt-1 px-0.5 snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {destinations.map((dest, index) => {
            const t = dest.translations as
              | Record<string, { name?: string; description?: string }>
              | null
              | undefined;
            const localizedName = t?.[language]?.name || getLocalizedDestinationName(dest.slug, language, t?.en?.name || dest.name);
            const localizedDesc = t?.[language]?.description || t?.en?.description || dest.description;
            const countryLabel = COUNTRY_NAMES[dest.countryCode || 'EG'] || dest.countryCode || 'Egypt';
            const staysCount = dest._count.stayProperties ?? 0;

            return (
              <div
                key={dest.id}
                className="group relative w-[72vw] sm:w-[255px] lg:w-[270px] shrink-0 snap-start overflow-hidden rounded-[1.75rem] shadow-xl shadow-black/40 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[#00E5FF]/20"
              >
                <div className={`aspect-[4/5] bg-gradient-to-br ${getGradient(index)} p-5 flex flex-col justify-between relative`}>
                  {dest.imageUrl && (
                    <Image
                      src={dest.imageUrl}
                      alt={localizedName}
                      fill
                      sizes="(max-width: 640px) 72vw, (max-width: 1024px) 33vw, 20vw"
                      className="object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
                      unoptimized={isSupabaseStorageImage(dest.imageUrl)}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/55 to-black/20" />

                  <Link
                    href={`/experiences?destination=${dest.slug}`}
                    className="relative z-10 self-start inline-flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md border border-white/15 hover:border-[#00E5FF]"
                  >
                    <MapPin className="h-3 w-3 text-[#FFD700]" />
                    <span>{localizedName} · {countryLabel}</span>
                  </Link>

                  <div className="relative z-10">
                    <Link href={`/experiences?destination=${dest.slug}`}>
                      <h3 className="text-lg font-black text-white hover:text-[#00E5FF] transition-colors">
                        {localizedName}
                      </h3>
                    </Link>
                    {localizedDesc && (
                      <p className="mt-1 mb-3 text-xs leading-5 text-white/80 line-clamp-2">
                        {localizedDesc}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/15">
                      <Link
                        href={`/experiences?destination=${dest.slug}`}
                        className="rounded-lg bg-[#00E5FF]/15 border border-[#00E5FF]/30 px-2.5 py-1 text-[11px] font-bold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#070F1E] transition-colors"
                      >
                        {dest._count.tours} Experiences
                      </Link>
                      {staysEnabled && (
                        <Link
                          href={`/stays?destination=${dest.slug}`}
                          className="rounded-lg bg-[#EAB308]/15 border border-[#EAB308]/30 px-2.5 py-1 text-[11px] font-bold text-[#EAB308] hover:bg-[#EAB308] hover:text-[#070F1E] transition-colors"
                        >
                          {staysCount} Stays
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
