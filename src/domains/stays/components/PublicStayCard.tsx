'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MapPin, BedDouble, Users, Building2, Heart } from 'lucide-react';
import { formatMinorMoney } from '@/core/money/money';
import { useWishlist } from '@/context/WishlistContext';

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
    <article className="group relative overflow-hidden rounded-xl sm:rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#0D213F] via-[#0B1528] to-[#070F1E] shadow-xl shadow-black/40 transition-all duration-300 hover:-translate-y-1 sm:hover:-translate-y-1.5 hover:border-[#00E5FF]/40">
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
        className="relative flex h-[360px] sm:h-[410px] flex-col justify-between overflow-hidden"
      >
        <div className="absolute inset-0 z-0 overflow-hidden">
          {hasCover ? (
            <img
              src={stay.coverImage!}
              alt={title}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Building2 className="h-14 w-14 text-[#00E5FF]/20" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/55 to-black/25" />
        </div>

        {/* Top Badges padded right (pr-14) so Heart button never overlaps */}
        <div className="relative z-10 flex flex-wrap items-center gap-2 p-4 pr-14">
          <span className="rounded-full bg-[#070F1E]/80 backdrop-blur-md border border-white/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#FFD700]">
            {stay.propertyType.replaceAll('_', ' ')}
          </span>
          <span className="rounded-full bg-[#070F1E]/85 backdrop-blur-md border border-[#00E5FF]/30 px-3 py-1 text-[11px] font-black text-[#00E5FF]">
            {stay.purpose.replaceAll('_', ' ')}
          </span>
        </div>

        <div className="relative z-10 flex flex-col justify-end p-5 space-y-2">
          {locationText && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#00E5FF]">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{locationText}</span>
            </div>
          )}
          <h3 className="text-base font-black leading-snug text-white line-clamp-2 group-hover:text-[#00E5FF] transition-colors">
            {title}
          </h3>
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-300">
            <span className="inline-flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5 text-slate-400" />
              {stay.bedrooms} BR
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              Up to {stay.maxGuests}
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-white/15 pt-2.5">
            <span className="text-lg font-black text-[#FFD700]">{priceText}</span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md group-hover:bg-[#00E5FF] group-hover:text-[#070F1E] transition-colors">
              Explore →
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
