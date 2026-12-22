'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Clock,
  MapPin,
  Star,
  Waves,
  Mountain,
  Landmark,
  Sparkles,
  Ticket,
  Flame,
  CheckCircle2,
  Wallet,
  Heart,
} from 'lucide-react';
import CarouselImages from '@/components/ui/CarouselImages';

import { useLanguage } from '@/context/LanguageContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useWishlist } from '@/context/WishlistContext';
import { getCategoryGradient, normalizeCategory } from '@/utils/tourCategory';
import { getLocalizedDestinationName, getLocalizedCategoryName } from '@/utils/destinationTranslations';

export interface PublicTourCardData {
  id: string;
  slug: string;
  coverImage: string | null;
  galleryImages?: string[] | null;
  thumbnailUrl: string | null;
  basePriceUSD: number | null;
  basePrice: number | null;
  duration: string | null;
  durationHours: number | null;
  translations: unknown;
  displayExcerpt?: boolean | null;
  cardExcerpt?: string | null;
  category: string | null;
  ratingAverage: number;
  ratingCount: number;
  priceAdult: number | null;
  adultPrice: number | null;
  originalPrice?: number | null;
  isBestSeller?: boolean | null;
  isFeatured?: boolean | null;
  isNew?: boolean | null;
  customBadge?: string | null;
  hotelPickupIncluded?: boolean | null;
  allowPayAtLocation?: boolean | null;
  freeCancellationHours?: number | null;
  instantConfirmation?: boolean | null;
  destination: { name: string; slug: string } | null;
}

function getCategoryIcon(category: ReturnType<typeof normalizeCategory>) {
  if (category === 'Safari') return <Mountain className="h-4 w-4 text-[#EAB308]" />;
  if (category === 'Cultural') return <Landmark className="h-4 w-4 text-[#A78BFA]" />;
  if (category === 'Spa') return <Sparkles className="h-4 w-4 text-[#34D399]" />;
  if (category === 'Entertainment') return <Ticket className="h-4 w-4 text-[#F472B6]" />;
  return <Waves className="h-4 w-4 text-[#06B6D4]" />;
}

function RatingStars({ ratingAverage }: { ratingAverage: number }) {
  const rounded = Math.round(ratingAverage);
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={`h-3.5 w-3.5 ${
            index < rounded
              ? 'fill-[#FFD700] text-[#FFD700]'
              : 'fill-slate-700/60 text-slate-700/60'
          }`}
        />
      ))}
    </div>
  );
}

export default function PublicTourCard({
  tour,
  priority = false,
}: {
  tour: PublicTourCardData;
  priority?: boolean;
}) {
  const { dict, language } = useLanguage();
  const { formatPrice } = useCurrency();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [isHovered, setIsHovered] = useState(false);
  // isSlideshowActive: mobile-only touch-triggered auto-advance; stops when card leaves viewport
  const [isSlideshowActive, setIsSlideshowActive] = useState(false);
  const [wishAnim, setWishAnim] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !isSlideshowActive || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setIsSlideshowActive(false);
      },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [isSlideshowActive]);

  const wishlisted = isWishlisted(tour.id);

  const handleWishlistToggle = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const price = tour.priceAdult ?? tour.adultPrice ?? tour.basePriceUSD ?? tour.basePrice ?? 0;
      const t = tour.translations as Record<string, { title?: string }> | undefined;
      const title =
        (t as any)?.[language]?.title ||
        (t as any)?.en?.title ||
        'Untitled Experience';
      toggleWishlist({
        id: tour.id,
        slug: tour.slug,
        title,
        coverImage: tour.coverImage || '',
        priceUSD: price,
        ratingAverage: tour.ratingAverage,
        ratingCount: tour.ratingCount,
        duration: tour.duration ?? undefined,
        durationHours: tour.durationHours,
        destinationName: tour.destination?.name,
        category: tour.category,
        addedAt: Date.now(),
      });
      setWishAnim(true);
      setTimeout(() => setWishAnim(false), 400);
    },
    [tour, language, toggleWishlist]
  );

  const t = tour.translations as Record<
    string,
    { title?: string; description?: string; cardExcerpt?: string }
  > | undefined;
  const langT = (t as any)?.[language] || {};
  const enT = (t as any)?.en || {};

  const title = langT.title || enT.title || 'Untitled Experience';
  const description =
    langT.cardExcerpt ||
    langT.description ||
    enT.cardExcerpt ||
    enT.description ||
    tour.cardExcerpt ||
    '';

  const cat = normalizeCategory(tour.category);

  const getLocalizedCategory = (c: ReturnType<typeof normalizeCategory>) => {
    if (c === 'Safari') return dict.catalog.safari;
    if (c === 'Cultural') return dict.catalog.cultural;
    if (c === 'Spa') return dict.catalog.spa;
    if (c === 'Entertainment') return dict.catalog.entertainment;
    return dict.catalog.sea;
  };

  const formatTourCategory = (raw: string | null | undefined) => {
    return getLocalizedCategoryName(raw, language, dict) || getLocalizedCategory(cat);
  };

  const gallery = (tour.galleryImages || []).filter(Boolean) as string[];
  const allImages = [tour.coverImage, ...gallery].filter(
    (x): x is string => typeof x === 'string' && x.length > 0
  );
  const price = tour.priceAdult ?? tour.adultPrice ?? tour.basePriceUSD ?? tour.basePrice;
  const duration = tour.duration || `${tour.durationHours ?? 0}h`;
  const hasDiscount = Boolean(tour.originalPrice && price && tour.originalPrice > price);
  const discountPercent = hasDiscount
    ? Math.round((1 - price! / tour.originalPrice!) * 100)
    : 0;

  return (
    <article
      ref={cardRef}
      className="talago-photo-card group relative overflow-hidden rounded-[1.75rem] sm:rounded-[2.25rem] min-h-0 border border-slate-200/80 dark:border-white/10 bg-gradient-to-b from-white/[0.05] via-[#0B1528]/60 to-[#070F1E] shadow-lg shadow-slate-900/15 dark:shadow-xl dark:shadow-black/40 transition-all duration-300 hover:-translate-y-1 sm:hover:-translate-y-1.5 hover:border-sky-500/60 dark:hover:border-[#00E5FF]/40 hover:shadow-xl"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsSlideshowActive(true)}
    >
      {/* ── Wishlist Heart Button (44×44px accessible touch target, top-right) ── */}
      <button
        type="button"
        onClick={handleWishlistToggle}
        aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        className={`absolute right-2 top-2 z-20 flex h-11 w-11 items-center justify-center rounded-full transition-all duration-200 ${
          wishlisted
            ? 'opacity-100'
            : 'opacity-90 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
        } ${wishAnim ? 'scale-125' : 'scale-100'}`}
      >
        <span
          className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 ${
            wishlisted
              ? 'border-rose-500/60 bg-rose-500/90 shadow-lg shadow-rose-500/40'
              : 'border-white/20 bg-[#070F1E]/75'
          }`}
        >
          <Heart
            className={`h-3 w-3 sm:h-3.5 sm:w-3.5 transition-all duration-200 ${
              wishlisted ? 'fill-white text-white' : 'text-white/80'
            }`}
          />
        </span>
      </button>

      {/* ════════════════════════════════════════════════════════════════
          UNIFIED FULL-BLEED IMAGE CARD (Mobile + Desktop)
          Photo fills 100% of the card; all details overlaid cleanly.
          ════════════════════════════════════════════════════════════════ */}
      <Link
        href={`/experiences/${tour.slug}`}
        className="relative flex h-[445px] sm:h-[465px] flex-col justify-between overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00E5FF]"
      >
        {/* Full-Bleed Background Media */}
        <div className="absolute inset-0 z-0 overflow-hidden bg-[#070F1E]">
          {allImages.length > 0 ? (
            <CarouselImages
              images={allImages}
              isHovered={isHovered}
              isSlideshowActive={isSlideshowActive}
              tourId={tour.id}
              priority={priority}
            />
          ) : (
            <div className={`h-full w-full bg-gradient-to-br ${getCategoryGradient(cat)}`} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/45 via-30% to-transparent" />
        </div>

        {/* Top Badges — padded right (pr-14) so Wishlist Heart never overlaps badges */}
        <div className="relative z-10 flex flex-wrap items-center gap-2 p-4 pr-14">
          <span className="flex items-center gap-1.5 rounded-full border border-white/20 bg-[#070F1E]/80 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#00E5FF] backdrop-blur-md">
            <MapPin className="h-3 w-3 text-[#00E5FF]" />
            {tour.destination?.name || 'Red Sea'}
          </span>

          {hasDiscount && (
            <span className="rounded-full bg-gradient-to-r from-[#FF5B00] to-rose-600 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white shadow-lg shadow-rose-500/35">
              -{discountPercent}% OFF
            </span>
          )}

          {tour.isBestSeller ? (
            <span className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FFD700] to-[#EAB308] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#070F1E] shadow-lg">
              <Flame className="h-3 w-3 fill-[#070F1E]" />
              {dict.catalog.bestSeller}
            </span>
          ) : tour.isFeatured ? (
            <span className="flex items-center gap-1 rounded-full border border-[#00E5FF]/40 bg-[#00E5FF]/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#00E5FF] backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              {dict.catalog.featured}
            </span>
          ) : tour.isNew ? (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-400 backdrop-blur-md">
              {dict.catalog.isNew}
            </span>
          ) : null}
        </div>

        {/* Bottom Content Overlay on Full-Bleed Card — compact 3-layer hierarchy with guaranteed contrast */}
        <div
          className="relative z-10 flex flex-col justify-end p-4 pt-12 sm:p-5 sm:pt-14 min-w-0"
          style={{
            background:
              'linear-gradient(to top, rgba(7,15,30,0.96) 0%, rgba(7,15,30,0.84) 55%, rgba(7,15,30,0.38) 82%, transparent 100%)',
          }}
        >
          {/* Category + Rating Row (compact single line) */}
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#070F1E]/75 px-2 py-0.5 text-[10px] font-bold text-slate-200 backdrop-blur-md">
              {getCategoryIcon(cat)}
              <span>{formatTourCategory(tour.category)}</span>
            </div>

            {tour.ratingCount > 0 && (
              <div className="flex items-center gap-1">
                <RatingStars ratingAverage={tour.ratingAverage} />
                <span className="text-xs font-bold text-white">{tour.ratingAverage.toFixed(1)}</span>
                <span className="text-[10px] text-slate-300">({tour.ratingCount})</span>
              </div>
            )}
          </div>

          {/* Title */}
          <h3 className="text-base sm:text-[17px] font-black leading-snug text-white transition-colors group-hover:text-[#00E5FF] line-clamp-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {title}
          </h3>

          {/* Max 2 Trust Pills */}
          {(tour.hotelPickupIncluded || tour.allowPayAtLocation || Boolean(tour.freeCancellationHours && tour.freeCancellationHours > 0)) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {tour.hotelPickupIncluded && (
                <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300 backdrop-blur-sm">
                  <MapPin className="h-2.5 w-2.5" />
                  Hotel Pickup
                </span>
              )}
              {tour.allowPayAtLocation ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300 backdrop-blur-sm">
                  <Wallet className="h-2.5 w-2.5" />
                  Pay on Arrival
                </span>
              ) : Boolean(tour.freeCancellationHours && tour.freeCancellationHours > 0) ? (
                <span className="rounded-md border border-teal-500/30 bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-300 backdrop-blur-sm">
                  Free cancel ({tour.freeCancellationHours}h)
                </span>
              ) : null}
            </div>
          )}

          {/* Price Footer + Duration / Instant metadata (no Explore button) */}
          <div className="mt-2.5 flex items-end justify-between gap-2 border-t border-white/15 pt-2.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                {dict.catalog.startingAt}
              </p>
              <div className="flex items-baseline gap-1.5">
                {price != null && price > 0 ? (
                  <span className="text-lg sm:text-xl font-black text-[#FFD700]">
                    {formatPrice(price, { round: true })}
                  </span>
                ) : (
                  <span className="text-sm font-bold text-amber-400">Price on request</span>
                )}
                {hasDiscount && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatPrice(tour.originalPrice!, { round: true })}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#070F1E]/80 px-2.5 py-1 text-[11px] font-bold text-slate-200 backdrop-blur-md">
                <Clock className="h-3 w-3 text-[#FFD700]" />
                {duration}
              </span>
              {tour.instantConfirmation !== false && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300 backdrop-blur-md">
                  <CheckCircle2 className="h-3 w-3" />
                  {dict.catalog.instant}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
