'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, MapPin } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { isSupabaseStorageImage } from '@/utils/imageOptimization';
import { getLocalizedDestinationName } from '@/utils/destinationTranslations';

interface DestinationData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  translations?: unknown;
  _count: { tours: number };
}

interface PopularDestinationsProps {
  destinations: DestinationData[];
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

export default function PopularDestinations({ destinations }: PopularDestinationsProps) {
  const { dict, language } = useLanguage();

  if (destinations.length === 0) return null;

  return (
    <section className="bg-[#070F1E] px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-black uppercase tracking-[0.25em] text-[#EAB308]">
              {dict.navbar.destinations}
            </p>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl lg:text-4xl">
              {(dict.catalog as any).popularDestinations || 'Popular Destinations'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
              {(dict.catalog as any).popularDestinationsSubtitle ||
                'Explore your destination’s most iconic regions across the coastal, Nile Valley, and desert oases.'}
            </p>
          </div>
          <Link
            href="/experiences"
            className="inline-flex self-start sm:self-auto items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-black text-white transition-all duration-300 hover:scale-[1.02] hover:border-[#EAB308]/40 hover:bg-[#EAB308]/10 hover:text-[#EAB308]"
          >
            {dict.catalog.viewAllDestinations}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Responsive layout: Touch-friendly horizontal snap on mobile, 5-col grid on desktop */}
        <div className="flex gap-3.5 overflow-x-auto pb-4 pt-1 px-0.5 sm:grid sm:grid-cols-3 lg:grid-cols-5 sm:gap-4 lg:gap-5 scrollbar-none snap-x snap-mandatory scroll-smooth -webkit-overflow-scrolling-touch">
          {destinations.map((dest, index) => {
            const t = dest.translations as
              | Record<string, { name?: string; description?: string }>
              | null
              | undefined;
            const localizedName = t?.[language]?.name || getLocalizedDestinationName(dest.slug, language, t?.en?.name || dest.name);
            const localizedDesc = t?.[language]?.description || t?.en?.description || dest.description;

            return (
              <Link
                key={dest.id}
                href={`/experiences?destination=${dest.slug}`}
                className="group relative w-[72vw] max-w-[270px] shrink-0 snap-start sm:w-auto overflow-hidden rounded-[1.75rem] shadow-xl shadow-black/40 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[#00E5FF]/20"
              >
                <div className={`aspect-[4/5] bg-gradient-to-br ${getGradient(index)} p-5 flex flex-col justify-end relative`}>
                  {dest.imageUrl && (
                    <Image
                      src={dest.imageUrl}
                      alt={localizedName}
                      fill
                      sizes="(max-width: 640px) 72vw, (max-width: 1024px) 33vw, 20vw"
                      className="object-cover opacity-60 transition-transform duration-500 group-hover:scale-105"
                      unoptimized={isSupabaseStorageImage(dest.imageUrl)}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/40 to-transparent" />
                  <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full border-[16px] border-white/5" />

                  <div className="relative z-10">
                    <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm border border-white/10">
                      <MapPin className="h-3 w-3 text-[#FFD700]" />
                      {localizedName}
                    </div>
                    {localizedDesc && (
                      <p className="mb-3 text-xs leading-5 text-white/80 line-clamp-2">
                        {localizedDesc}
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-1 border-t border-white/10">
                      <span className="text-[11px] font-bold text-slate-300">
                        {dest._count.tours} {dest._count.tours === 1 ? 'tour' : 'tours'}
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition-all duration-300 group-hover:bg-[#00E5FF] group-hover:text-[#070F1E] group-hover:scale-110">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
