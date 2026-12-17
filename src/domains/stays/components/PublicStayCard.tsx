'use client';

import Link from 'next/link';
import { MapPin, BedDouble, Users, Building2 } from 'lucide-react';
import { formatMinorMoney } from '@/core/money/money';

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

  return (
    <Link
      href={`/stays/${stay.slug}`}
      className="group relative block aspect-[4/5] overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-br from-[#0D213F] via-[#0B1528] to-[#070F1E] shadow-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#00E5FF]/40"
    >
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
      <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/35 to-black/20" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3.5">
        <span className="rounded-full bg-[#070F1E]/80 backdrop-blur-md border border-white/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#FFD700]">
          {stay.propertyType.replaceAll('_', ' ')}
        </span>
        <span className="rounded-full bg-[#070F1E]/85 backdrop-blur-md border border-[#00E5FF]/30 px-3 py-1 text-xs font-black text-[#00E5FF]">
          {priceText}
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-4 space-y-1.5">
        {locationText && (
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#00E5FF]">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{locationText}</span>
          </div>
        )}
        <h3 className="text-base font-black leading-snug text-white line-clamp-2 group-hover:text-[#00E5FF] transition-colors">
          {title}
        </h3>
        <div className="flex items-center gap-3 pt-1 text-[11px] font-semibold text-slate-300">
          <span className="inline-flex items-center gap-1">
            <BedDouble className="h-3.5 w-3.5 text-slate-400" />
            {stay.bedrooms} BR
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            Up to {stay.maxGuests}
          </span>
        </div>
      </div>
    </Link>
  );
}
