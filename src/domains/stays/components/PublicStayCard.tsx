'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, BedDouble, Users, Building2, Heart } from 'lucide-react';
import { formatMinorMoney } from '@/core/money/money';
import { useWishlist } from '@/context/WishlistContext';
import CarouselImages from '@/components/ui/CarouselImages';

export interface PublicStayCardData {
  id: string;
  slug: string;
  purpose: string;
  propertyType: string;
  city: string | null;
  countryCode: string;
  currency: string;
  nightlyPriceMinor: string | null;
  monthlyPriceMinor: string | null;
  salePriceMinor: string | null;
  bedrooms: number;
  maxGuests: number;
  coverImage: string | null;
  galleryImages?: string[] | null;
  destination?: { name: string; slug: string; countryCode: string } | null;
  localized?: { title?: string | null; summary?: string | null } | null;
}

const COUNTRY_NAMES: Record<string, string> = {
  EG: 'Egypt',
  TR: 'Turkey',
  AE: 'UAE',
  SA: 'Saudi Arabia',
  GR: 'Greece',
  IT: 'Italy',
  FR: 'France',
  ES: 'Spain',
};

export default function PublicStayCard({ stay }: { stay: PublicStayCardData }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [wishAnim, setWishAnim] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isSlideshowActive, setIsSlideshowActive] = useState(false);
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

  const title = stay.localized?.title || stay.slug;
  const priceMinor =
    stay.purpose === 'PROPERTY_FOR_SALE'
      ? stay.salePriceMinor
      : stay.purpose === 'LONG_TERM_RENTAL'
        ? stay.monthlyPriceMinor
        : stay.nightlyPriceMinor;
  const unitLabel =
    stay.purpose === 'PROPERTY_FOR_SALE'
      ? 'Sale'
      : stay.purpose === 'LONG_TERM_RENTAL'
        ? '/mo'
        : '/night';

  const priceText = priceMinor
    ? `${formatMinorMoney(BigInt(priceMinor), stay.currency)}${unitLabel === 'Sale' ? '' : ` ${unitLabel}`}`
    : 'Enquire';

  const locationText = [
    stay.city || stay.destination?.name,
    COUNTRY_NAMES[stay.countryCode] || stay.countryCode,
  ]
    .filter(Boolean)
    .join(', ');

  const hasCover = Boolean(stay.coverImage && stay.coverImage !== '/talago-hero-red-sea-desert.png');
  const allImages = [
    ...(hasCover ? [stay.coverImage!] : []),
    ...((stay.galleryImages || []).filter((u): u is string => Boolean(u) && u !== stay.coverImage)),
  ];
  const wishlisted = isWishlisted(stay.id);

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setWishAnim(true);
    setTimeout(() => setWishAnim(false), 350);
    toggleWishlist({
      id: stay.id,
      slug: stay.slug,
      title,
      coverImage: hasCover ? stay.coverImage! : '',
      priceUSD: priceMinor ? Number(priceMinor) / 100 : 0,
      ratingAverage: 0,
      ratingCount: 0,
      duration: unitLabel === 'Sale' ? 'For Sale' : unitLabel === '/mo' ? 'Monthly' : 'Nightly',
      durationHours: null,
      destinationName: locationText || 'Talago Stays',
      category: stay.propertyType,
      addedAt: Date.now(),
    });
  };

  return (
    <article
      ref={cardRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsSlideshowActive(true)}
      className="talago-photo-card group relative overflow-hidden rounded-[1.75rem] sm:rounded-[2.25rem] border border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-[#0D213F] via-[#0B1528] to-[#070F1E] shadow-lg shadow-slate-900/15 dark:shadow-xl dark:shadow-black/40 transition-all duration-300 hover:-translate-y-1 sm:hover:-translate-y-1.5 hover:border-sky-500/60 dark:hover:border-[#00E5FF]/40 hover:shadow-xl"
    >
      <button
        type="button"
        onClick={handleWishlist}
        aria-label={wishlisted ? 'Remove stay from wishlist' : 'Save stay to wishlist'}
        className={`absolute right-2 top-2 z-20 flex h-11 w-11 items-center justify-center rounded-full transition-all duration-200 ${
          wishlisted ? 'opacity-100' : 'opacity-90 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
        } ${wishAnim ? 'scale-125' : 'scale-100'}`}
      >
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all ${
            wishlisted
              ? 'border-rose-500/60 bg-rose-500/90 shadow-lg shadow-rose-500/40'
              : 'border-white/20 bg-[#070F1E]/75'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${wishlisted ? 'fill-white text-white' : 'text-white/85'}`} />
        </span>
      </button>

      <Link
        href={`/stays/${stay.slug}`}
        className="relative flex h-[445px] sm:h-[465px] flex-col justify-between overflow-hidden"
      >
        <div className="absolute inset-0 z-0 overflow-hidden">
          {allImages.length > 0 ? (
            <CarouselImages
              images={allImages}
              isHovered={isHovered}
              isSlideshowActive={isSlideshowActive}
              tourId={stay.id}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Building2 className="h-14 w-14 text-[#00E5FF]/20" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/45 via-30% to-transparent" />
        </div>

        {/* Top Badges padded right (pr-14) so Heart button never overlaps */}
        <div className="relative z-10 flex flex-wrap items-center gap-2 p-3.5 sm:p-4 pr-14">
          <span className="rounded-full bg-[#070F1E]/80 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#FFD700]">
            {stay.propertyType.replaceAll('_', ' ')}
          </span>
          <span className="rounded-full bg-[#070F1E]/85 backdrop-blur-md border border-[#00E5FF]/30 px-2.5 py-1 text-[10px] font-black text-[#00E5FF]">
            {stay.purpose.replaceAll('_', ' ')}
          </span>
        </div>

        <div
          className="relative z-10 flex flex-col justify-end p-4 pt-12 sm:p-5 sm:pt-14 space-y-2"
          style={{
            background:
              'linear-gradient(to top, rgba(7,15,30,0.96) 0%, rgba(7,15,30,0.84) 55%, rgba(7,15,30,0.38) 82%, transparent 100%)',
          }}
        >
          {locationText && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#00E5FF] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{locationText}</span>
            </div>
          )}
          <h3 className="text-base sm:text-[17px] font-black leading-snug text-white line-clamp-2 group-hover:text-[#00E5FF] transition-colors drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {title}
          </h3>

          <div className="mt-1 flex items-center justify-between gap-2 border-t border-white/15 pt-2.5">
            <span className="text-lg sm:text-xl font-black text-[#FFD700]">{priceText}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#070F1E]/80 px-2.5 py-1 text-[11px] font-bold text-slate-200 backdrop-blur-md">
                <BedDouble className="h-3 w-3 text-[#00E5FF]" />
                {stay.bedrooms} BR
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#070F1E]/80 px-2.5 py-1 text-[11px] font-bold text-slate-200 backdrop-blur-md">
                <Users className="h-3 w-3 text-[#FFD700]" />
                {stay.maxGuests}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
