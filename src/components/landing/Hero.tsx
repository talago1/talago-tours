'use client';

import { useState, useRef, useEffect, MouseEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Search,
  Sparkles,
  Star,
  ShieldCheck,
  CheckCircle2,
  Globe2,
  MapPin,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface HeroSearchDestination {
  name: string;
  slug: string;
  description?: string;
}

export interface HeroPopularTour {
  title: string;
  slug: string;
  category?: string | null;
  destinationName?: string;
  price?: number | null;
}

export interface HeroShowcaseDestination {
  name: string;
  subtitle: string;
  image: string;
  tag: string;
  price: string;
  rating: string;
  link: string;
}

export interface HeroProps {
  heroBackground?: string;
  heroBackgroundMobile?: string;
  heroOverlayOpacity?: number;
  showHero?: boolean;
  showHeroBackground?: boolean;
  conciergePickImage?: string;
  conciergePickTitle?: string;
  conciergePickDescription?: string;
  conciergePickBadge?: string;
  conciergePickPrice?: string;
  conciergePickLink?: string;
  showConciergePick?: boolean;

  heroBadge?: string;
  heroTitle?: string;
  heroTagline?: string;
  heroDescription?: string;
  showHeroBadge?: boolean;
  showHeroTitle?: boolean;
  showHeroTagline?: boolean;
  showHeroDescription?: boolean;
  showHeroTrust?: boolean;
  showHeroSearch?: boolean;

  heroPrimaryBtnText?: string;
  heroPrimaryBtnLink?: string;
  showPrimaryBtn?: boolean;
  heroSecondaryBtnText?: string;
  heroSecondaryBtnLink?: string;
  showSecondaryBtn?: boolean;

  showHeroMetrics?: boolean;
  heroMetric1Value?: string;
  heroMetric1Label?: string;
  heroMetric2Value?: string;
  heroMetric2Label?: string;
  heroMetric3Value?: string;
  heroMetric3Label?: string;

  /** Destinations pulled from the database, shown in the rotating 3D card. */
  showcaseDestinations?: HeroShowcaseDestination[];
  /** Search autocomplete destinations. */
  searchDestinations?: HeroSearchDestination[];
  /** Search autocomplete tours. */
  popularTours?: HeroPopularTour[];
  /** Live count of bookable tours, rendered in the card footer. */
  activeTourCount?: number;
  enabledVerticals?: {
    EXPERIENCE: boolean;
    STAY: boolean;
    TRANSFER: boolean;
    SERVICE: boolean;
  };
  heroTranslations?: Record<string, any>;
}

export default function Hero({
  heroBackground,
  heroBackgroundMobile,
  heroOverlayOpacity = 40,
  showHero = true,
  showHeroBackground = true,
  conciergePickImage,
  conciergePickTitle,
  conciergePickDescription,
  conciergePickBadge,
  conciergePickPrice,
  conciergePickLink,
  showConciergePick = true,
  heroBadge,
  heroTitle,
  heroTagline,
  heroDescription,
  showHeroBadge = true,
  showHeroTitle = true,
  showHeroTagline = true,
  showHeroDescription = true,
  showHeroTrust = true,
  showHeroSearch = true,
  heroPrimaryBtnText,
  heroPrimaryBtnLink = '/tours',
  showPrimaryBtn = true,
  heroSecondaryBtnText,
  heroSecondaryBtnLink = '/#verified-reviews',
  showSecondaryBtn = true,
  showHeroMetrics = false,
  heroMetric1Value,
  heroMetric1Label,
  heroMetric2Value,
  heroMetric2Label,
  heroMetric3Value,
  heroMetric3Label,
  showcaseDestinations = [],
  searchDestinations = [],
  popularTours = [],
  activeTourCount,
  enabledVerticals = { EXPERIENCE: true, STAY: true, TRANSFER: true, SERVICE: true },
  heroTranslations,
}: HeroProps) {
  const { dict, language } = useLanguage();
  const router = useRouter();
  const [heroError, setHeroError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVertical, setActiveVertical] = useState<'ALL' | 'EXPERIENCE' | 'STAY' | 'TRANSFER' | 'SERVICE'>('ALL');
  const [searchDate, setSearchDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [guestCount, setGuestCount] = useState('2');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: globalThis.MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearchFocused(false);
    const params = new URLSearchParams();
    if (activeVertical !== 'ALL') params.set('vertical', activeVertical);
    const q = searchQuery.trim();
    if (q) params.set('search', q);
    if (searchDate) {
      params.set(activeVertical === 'STAY' ? 'checkIn' : 'date', searchDate);
    }
    if (activeVertical === 'STAY' && checkOutDate) {
      params.set('checkOut', checkOutDate);
    }
    if (guestCount && Number(guestCount) > 0) {
      params.set('guests', guestCount);
    }
    const qs = params.toString();
    router.push(qs ? `/tours?${qs}` : '/tours');
  };

  const EXPERIENCE_CATEGORIES = [
    { key: 'snorkeling', label: (dict.hero as any)?.categories?.snorkeling || 'Snorkeling & Coral Reefs' },
    { key: 'desert', label: (dict.hero as any)?.categories?.desert || 'Desert Quad & Camel Safari' },
    { key: 'sea', label: (dict.hero as any)?.categories?.sea || 'Private Yacht & Island Cruises' },
    { key: 'adventure', label: (dict.hero as any)?.categories?.adventure || 'Adventure & Water Sports' },
    { key: 'historical', label: (dict.hero as any)?.categories?.historical || 'Historical & Cultural Wonders' },
  ];

  const q = searchQuery.toLowerCase().trim();

  const matchingDestinations = searchDestinations
    .filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        (d.description && d.description.toLowerCase().includes(q))
    )
    .slice(0, 4);

  const matchingCategories = EXPERIENCE_CATEGORIES.filter(
    (c) => !q || c.label.toLowerCase().includes(q) || c.key.toLowerCase().includes(q)
  ).slice(0, 3);

  const matchingTours = popularTours
    .filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.destinationName && t.destinationName.toLowerCase().includes(q))
    )
    .slice(0, 4);

  const showSuggestions =
    isSearchFocused &&
    (matchingDestinations.length > 0 || matchingTours.length > 0 || matchingCategories.length > 0 || q.length > 0);

  // 3D Card Interactive Tilt State
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovering, setIsHovering] = useState(false);

  // Local/relative assets (notably /uploads/* from the media uploader) are served
  // same-origin, so the optimizer can resize them safely. Absolute remote URLs are
  // left unoptimized in case the host rejects server-side fetches.
  const isRemote = (url?: string) => Boolean(url && /^https?:\/\//i.test(url));

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotX = ((y - centerY) / centerY) * -12;
    const rotY = ((x - centerX) / centerX) * 12;

    setRotateX(rotX);
    setRotateY(rotY);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setRotateX(0);
    setRotateY(0);
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const currentTrans = heroTranslations?.[language] || {};
  const heroDict = dict?.hero || ({} as any);

  const finalBadge =
    currentTrans.heroBadge ||
    (language === 'en' && heroBadge ? heroBadge : undefined) ||
    heroDict.badge ||
    heroBadge ||
    'GLOBAL LUXURY EXPERIENCE MARKETPLACE';

  const finalTitle =
    currentTrans.heroTitle ||
    (language === 'en' && heroTitle ? heroTitle : undefined) ||
    heroDict.title ||
    heroTitle ||
    'Discover Extraordinary World Experiences';

  const finalTagline =
    currentTrans.heroTagline ||
    (language === 'en' && heroTagline ? heroTagline : undefined) ||
    heroDict.tagline ||
    heroTagline ||
    'Handcrafted luxury yacht charters, virgin coral reefs, desert safaris & historic wonders.';

  const finalDescription =
    currentTrans.heroDescription ||
    (language === 'en' && heroDescription ? heroDescription : undefined) ||
    heroDict.description ||
    heroDescription ||
    'Curated 5-star experiences with vetted operators, guaranteed best rates, flexible cancellation, and VIP concierge.';

  const finalPrimaryBtn =
    currentTrans.heroPrimaryBtnText ||
    (language === 'en' && heroPrimaryBtnText ? heroPrimaryBtnText : undefined) ||
    heroDict.exploreButton ||
    heroPrimaryBtnText ||
    'Explore All Experiences';

  const finalSecondaryBtn =
    currentTrans.heroSecondaryBtnText ||
    (language === 'en' && heroSecondaryBtnText ? heroSecondaryBtnText : undefined) ||
    heroDict.guestProofButton ||
    heroSecondaryBtnText ||
    'Top Destinations';

  const conciergeTitle = currentTrans.conciergePickTitle || conciergePickTitle;
  const conciergeDescription = currentTrans.conciergePickDescription || conciergePickDescription;
  const conciergeBadge = currentTrans.conciergePickBadge || conciergePickBadge;
  const conciergePrice = currentTrans.conciergePickPrice || conciergePickPrice;

  // The featured card is only active if showConciergePick is explicitly enabled AND
  // a title or image is provided.
  // When disabled or unconfigured, NO replacement card or fallback destination is displayed.
  const hasFeaturedCard = Boolean(
    showConciergePick !== false &&
    (conciergeTitle || conciergePickTitle || conciergePickImage)
  );

  const currentShowcase: HeroShowcaseDestination | null = hasFeaturedCard
    ? {
        name: conciergeTitle || conciergePickTitle || heroDict.title || 'Signature Experience',
        subtitle: conciergeDescription || conciergePickDescription || heroDict.tagline || '',
        image: conciergePickImage || heroBackground || '/talago-hero-red-sea-desert.png',
        tag: conciergeBadge || conciergePickBadge || heroDict.concierge?.pick || heroDict.badge || '',
        price: conciergePrice || conciergePickPrice || '',
        rating: '',
        link: conciergePickLink || heroPrimaryBtnLink || '/tours',
      }
    : null;

  const heroMetrics = [
    { value: heroMetric1Value, label: heroMetric1Label },
    { value: heroMetric2Value, label: heroMetric2Label },
    { value: heroMetric3Value, label: heroMetric3Label },
  ].filter((m) => Boolean(m.value && m.label));

  if (!showHero) return null;

  return (
    <section className="relative z-30 overflow-visible bg-[#070F1E] text-[#F8FAFC]">
      {/* Background Image / Ambient Backdrop Wrapped with overflow-hidden */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {showHeroBackground !== false && !heroError && heroBackgroundMobile && (
          <Image
            src={heroBackgroundMobile}
            alt="Global luxury experiences and coastal landscapes"
            fill
            priority
            unoptimized={isRemote(heroBackgroundMobile)}
            sizes="100vw"
            className="scale-105 object-cover object-center md:hidden"
          />
        )}
        {showHeroBackground !== false && !heroError && (
          <Image
            src={heroBackground || '/talago-hero-red-sea-desert.png'}
            alt="Global luxury experiences and coastal landscapes"
            fill
            priority
            unoptimized={isRemote(heroBackground)}
            sizes="100vw"
            className={`scale-105 object-cover object-center ${heroBackgroundMobile ? 'hidden md:block' : ''}`}
            onError={() => setHeroError(true)}
          />
        )}

        {/* Adjustable Scrim (admin-controlled overlay) */}
        {showHeroBackground !== false && (
          <div
            className="absolute inset-0 bg-[#070F1E]"
            style={{ opacity: Math.min(Math.max(heroOverlayOpacity, 0), 95) / 100 }}
          />
        )}

        {/* Cinematic Dark & Ambient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#070F1E] via-[#070F1E]/90 to-[#070F1E]/75" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070F1E]/80 via-transparent to-[#070F1E]" />

        {/* Glowing Ambient Light Orbs */}
        <div className="pointer-events-none absolute -left-20 top-20 h-96 w-96 rounded-full bg-[#00E5FF]/10 blur-[120px]" />
        <div className="pointer-events-none absolute right-10 top-1/4 h-96 w-96 rounded-full bg-[#FFD700]/10 blur-[130px]" />
        <div className="pointer-events-none absolute bottom-10 left-1/3 h-80 w-80 rounded-full bg-[#06B6D4]/10 blur-[100px]" />
      </div>

      {/* Main Container - Compact and Balanced */}
      <div className="relative mx-auto max-w-7xl px-5 pt-28 pb-16 sm:px-8 lg:px-10 lg:pt-32 lg:pb-20">
        <div
          className={
            hasFeaturedCard
              ? 'grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14'
              : 'mx-auto max-w-4xl flex flex-col items-center text-center'
          }
        >
          {/* Left / Main Column: Global Typography & Value Proposition */}
          <div className={hasFeaturedCard ? 'w-full' : 'w-full flex flex-col items-center text-center'}>
            {/* Global Badge */}
            {showHeroBadge && (
              <div className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-[11px] font-black uppercase tracking-[0.22em] text-[#00E5FF] shadow-2xl backdrop-blur-md">
                <Globe2 className="h-3.5 w-3.5 animate-spin text-[#00E5FF] [animation-duration:12s]" />
                <span>{finalBadge}</span>
                <span className="flex h-2 w-2 rounded-full bg-[#10B981] shadow-sm shadow-[#10B981] animate-pulse" />
              </div>
            )}

            {/* Main Headline */}
            {showHeroTitle !== false && finalTitle && (
              <h1 className="text-3xl font-black leading-[1.08] tracking-tight text-white sm:text-4xl md:text-5xl lg:text-[3.25rem]">
                {finalTitle}
              </h1>
            )}

            {/* Brand Tagline */}
            {showHeroTagline && finalTagline && (
              <p className="mt-3 text-lg font-medium tracking-wide text-[#FFD700] sm:text-xl lg:text-2xl">
                {finalTagline}
              </p>
            )}

            {/* Description */}
            {showHeroDescription && finalDescription && (
              <p className={`mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base ${hasFeaturedCard ? '' : 'mx-auto'}`}>
                {finalDescription}
              </p>
            )}

            {/* Key Trust Checkmarks */}
            {showHeroTrust !== false && (
              <div className={`mt-6 flex flex-wrap items-center gap-y-2 gap-x-5 text-xs font-semibold text-slate-300 ${hasFeaturedCard ? '' : 'justify-center'}`}>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  {dict.hero.trust.instantConfirmation}
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#00E5FF]" />
                  {dict.hero.trust.freeCancellation}
                </span>
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-[#FFD700]" />
                  {dict.hero.trust.directRates}
                </span>
              </div>
            )}

            {/* Action Buttons */}
            {(showPrimaryBtn || showSecondaryBtn) && (
              <div className={`mt-7 flex flex-wrap items-center gap-3 ${hasFeaturedCard ? '' : 'justify-center'}`}>
                {showPrimaryBtn && (
                  <Link
                    href={heroPrimaryBtnLink || '/tours'}
                    className="group inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#00E5FF] to-[#0284C7] px-7 py-3.5 text-xs font-black uppercase tracking-[0.16em] text-[#070F1E] shadow-xl shadow-[#00E5FF]/20 transition-all duration-300 hover:scale-[1.03] hover:shadow-[#00E5FF]/40"
                  >
                    <span>{finalPrimaryBtn}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                )}

                {showSecondaryBtn && (
                  <Link
                    href={heroSecondaryBtnLink || '/#explore-trips'}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-xs font-black uppercase tracking-[0.16em] text-white backdrop-blur-md transition-all duration-300 hover:border-[#FFD700]/40 hover:bg-white/10"
                  >
                    <span>{finalSecondaryBtn}</span>
                  </Link>
                )}
              </div>
            )}

            {/* ── Hero Unified Multi-Vertical Search Bar with Autocomplete ── */}
            {showHeroSearch !== false && (
            <div ref={searchContainerRef} className={`relative mt-7 w-full max-w-2xl z-50 ${hasFeaturedCard ? '' : 'mx-auto'}`}>
              {/* Vertical Switcher Tabs */}
              <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                {[
                  { key: 'ALL' as const, label: 'All', show: true },
                  { key: 'EXPERIENCE' as const, label: 'Experiences', show: enabledVerticals.EXPERIENCE },
                  { key: 'STAY' as const, label: 'Stays', show: enabledVerticals.STAY },
                  { key: 'TRANSFER' as const, label: 'Transfers', show: enabledVerticals.TRANSFER },
                  { key: 'SERVICE' as const, label: 'Services', show: enabledVerticals.SERVICE },
                ]
                  .filter((t) => t.show)
                  .map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveVertical(tab.key)}
                      className={`rounded-full px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider transition ${
                        activeVertical === tab.key
                          ? 'bg-[#00E5FF] text-[#070F1E] shadow-md shadow-[#00E5FF]/25'
                          : 'border border-white/15 bg-white/[0.06] text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
              </div>
              <form
                onSubmit={handleSearch}
                className="flex w-full flex-wrap sm:flex-nowrap items-center gap-0 rounded-2xl border border-white/15 bg-white/[0.08] shadow-2xl shadow-black/40 backdrop-blur-md focus-within:border-[#00E5FF]/60 focus-within:bg-white/[0.12] transition-all duration-300"
              >
                <label htmlFor="hero-search" className="sr-only">Search experiences</label>
                <span className="flex items-center pl-4 text-slate-400">
                  <Search className="h-5 w-5 shrink-0 text-[#00E5FF]" />
                </span>
                <input
                  id="hero-search"
                  type="search"
                  autoComplete="off"
                  value={searchQuery}
                  onFocus={() => setIsSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSearchFocused(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setIsSearchFocused(false);
                  }}
                  placeholder={
                    activeVertical === 'STAY'
                      ? 'Destination or villa...'
                      : activeVertical === 'TRANSFER'
                      ? 'Pickup airport, hotel or route...'
                      : activeVertical === 'SERVICE'
                      ? 'Photographer, concierge, service...'
                      : (dict?.hero as any)?.searchPlaceholder || 'Search tours, stays, transfers…'
                  }
                  className="min-w-0 flex-1 bg-transparent py-3.5 pl-3 pr-2 text-sm text-white placeholder-slate-400 outline-none"
                />
                <div className="hidden md:flex items-center gap-2 border-l border-white/15 px-3 py-1.5">
                  <input
                    type="date"
                    aria-label={activeVertical === 'STAY' ? 'Check-in date' : 'Date'}
                    value={searchDate}
                    onChange={(e) => setSearchDate(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-slate-200 outline-none [color-scheme:dark]"
                  />
                  {activeVertical === 'STAY' && (
                    <>
                      <span className="text-slate-500 text-xs">→</span>
                      <input
                        type="date"
                        aria-label="Check-out date"
                        value={checkOutDate}
                        onChange={(e) => setCheckOutDate(e.target.value)}
                        className="bg-transparent text-xs font-semibold text-slate-200 outline-none [color-scheme:dark]"
                      />
                    </>
                  )}
                  {(activeVertical === 'EXPERIENCE' || activeVertical === 'STAY' || activeVertical === 'ALL') && (
                    <select
                      aria-label="Guests"
                      value={guestCount}
                      onChange={(e) => setGuestCount(e.target.value)}
                      className="border-l border-white/15 bg-transparent pl-2 text-xs font-semibold text-slate-200 outline-none"
                    >
                      <option value="1" className="bg-[#0B1528]">1 Guest</option>
                      <option value="2" className="bg-[#0B1528]">2 Guests</option>
                      <option value="4" className="bg-[#0B1528]">4 Guests</option>
                      <option value="6" className="bg-[#0B1528]">6+ Guests</option>
                    </select>
                  )}
                </div>
                <button
                  type="submit"
                  className="m-1.5 flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#0284C7] px-5 py-2.5 text-xs font-black uppercase tracking-[0.14em] text-[#070F1E] transition-all duration-200 hover:scale-[1.03] hover:shadow-md hover:shadow-[#00E5FF]/30 active:scale-95"
                >
                  <span className="hidden sm:inline">{(dict?.hero as any)?.searchBtn || 'Search'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Suggestions Dropdown */}
              {showSuggestions && (
                <div className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-2xl border border-white/15 bg-[#0B1528]/95 p-3 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-200 z-50">
                  {/* Destinations section */}
                  {matchingDestinations.length > 0 && (
                    <div className="mb-2">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-[#00E5FF]">
                        {(dict.hero as any)?.destinationsTitle || 'Destinations'}
                      </div>
                      <div className="space-y-1">
                        {matchingDestinations.map((d) => (
                          <button
                            key={d.slug}
                            type="button"
                            onClick={() => {
                              setIsSearchFocused(false);
                              router.push(`/tours?destination=${d.slug}`);
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-white transition hover:bg-white/10"
                          >
                            <span className="flex items-center gap-2 font-bold">
                              <MapPin className="h-3.5 w-3.5 text-[#00E5FF]" />
                              {d.name}
                            </span>
                            <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                              {(dict.hero as any)?.explore || 'Explore'}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tours section */}
                  {matchingTours.length > 0 && (
                    <div className="mb-2">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-[#FFD700]">
                        {(dict.hero as any)?.popularExperiences || 'Popular Experiences'}
                      </div>
                      <div className="space-y-1">
                        {matchingTours.map((t) => (
                          <button
                            key={t.slug}
                            type="button"
                            onClick={() => {
                              setIsSearchFocused(false);
                              router.push(`/tours/${t.slug}`);
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-white transition hover:bg-white/10"
                          >
                            <span className="truncate pr-2 font-medium">{t.title}</span>
                            {t.price ? (
                              <span className="shrink-0 text-[11px] font-bold text-[#00E5FF]">${t.price}</span>
                            ) : null}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Categories section */}
                  {matchingCategories.length > 0 && (
                    <div className="mb-2">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {(dict.hero as any)?.categoriesTitle || 'Categories'}
                      </div>
                      <div className="flex flex-wrap gap-1.5 p-1">
                        {matchingCategories.map((c) => (
                          <button
                            key={c.key}
                            type="button"
                            onClick={() => {
                              setIsSearchFocused(false);
                              router.push(`/tours?category=${c.key}`);
                            }}
                            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-300 transition hover:border-[#00E5FF]/40 hover:bg-[#00E5FF]/10 hover:text-white"
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty state when searching but no results */}
                  {q && matchingDestinations.length === 0 && matchingTours.length === 0 && matchingCategories.length === 0 && (
                    <div className="py-4 text-center text-xs text-slate-400">
                      {(dict.hero as any)?.noResultsFound || 'No matching experiences found'}
                    </div>
                  )}

                  {/* See all search results */}
                  {q && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsSearchFocused(false);
                        router.push(`/tours?search=${encodeURIComponent(searchQuery.trim())}`);
                      }}
                      className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 py-2 text-center text-xs font-bold text-[#00E5FF] transition hover:bg-[#00E5FF]/10"
                    >
                      <span>
                        {((dict.hero as any)?.seeAllResults || 'See all results for "{query}"').replace('{query}', searchQuery)}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
            )}

            {/* Admin-configured headline metrics */}
            {showHeroMetrics && heroMetrics.length > 0 && (
              <dl className={`mt-8 grid max-w-xl grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-3 ${hasFeaturedCard ? '' : 'mx-auto w-full'}`}>
                {heroMetrics.map((metric) => (
                  <div key={metric.label}>
                    <dt className="text-2xl font-black tracking-tight text-[#00E5FF]">
                      {metric.value}
                    </dt>
                    <dd className="mt-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                      {metric.label}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {/* Right Column: 3D Interactive Moving Showcase Card */}
          {hasFeaturedCard && currentShowcase && (
            <div
              className="relative mx-auto w-full max-w-lg select-none [perspective:1200px]"
              onMouseMove={handleMouseMove}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              {/* Ambient Behind Glow */}
              <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-[#00E5FF]/20 via-[#FFD700]/15 to-transparent blur-2xl transition-opacity duration-500 opacity-70 group-hover:opacity-100" />

              {/* 3D Tilted Glass Card Container */}
              <div
                ref={cardRef}
                style={{
                  transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(${isHovering ? 1.02 : 1}, ${isHovering ? 1.02 : 1}, 1)`,
                  transition: isHovering ? 'transform 0.1s ease-out' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                  transformStyle: 'preserve-3d',
                }}
                className="relative overflow-hidden rounded-[2.25rem] border border-white/20 bg-gradient-to-b from-white/15 via-[#0B1528]/85 to-[#070F1E]/95 p-4 shadow-2xl shadow-black/80 backdrop-blur-2xl"
              >
                {/* Dynamic Image Canvas */}
                <div className="relative aspect-[16/11] w-full overflow-hidden rounded-[1.75rem] bg-[#070F1E]">
                  <Image
                    src={currentShowcase.image}
                    alt={currentShowcase.name}
                    fill
                    unoptimized={isRemote(currentShowcase.image)}
                    sizes="(max-width: 768px) 100vw, 500px"
                    className="object-cover transition-all duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070F1E] via-[#070F1E]/30 to-transparent" />

                  {/* 3D Floating Top Badge */}
                  {currentShowcase.tag && (
                    <div
                      style={{ transform: 'translateZ(30px)' }}
                      className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/20 bg-[#070F1E]/80 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#FFD700] shadow-xl backdrop-blur-md"
                    >
                      <Sparkles className="h-3 w-3 text-[#FFD700]" />
                      <span>{currentShowcase.tag}</span>
                    </div>
                  )}

                  {/* 3D Floating Price Pill */}
                  {currentShowcase.price && (
                    <div
                      style={{ transform: 'translateZ(35px)' }}
                      className="absolute right-4 top-4 rounded-full bg-gradient-to-r from-[#FFD700] to-[#EAB308] px-3 py-1.5 text-xs font-black text-[#070F1E] shadow-xl"
                    >
                      {currentShowcase.price}
                    </div>
                  )}

                  {/* Dynamic Destination Info Bar */}
                  <div
                    style={{ transform: 'translateZ(25px)' }}
                    className="absolute bottom-3 left-3 right-3 rounded-xl border border-white/10 bg-[#070F1E]/90 p-3.5 backdrop-blur-md"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <Link href={currentShowcase.link} className="group/title inline-flex items-center gap-1.5">
                          <h4 className="text-base font-black text-white transition-colors group-hover/title:text-[#00E5FF]">
                            {currentShowcase.name}
                          </h4>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-all group-hover/title:translate-x-0.5 group-hover/title:text-[#00E5FF]" />
                        </Link>
                        {currentShowcase.subtitle && (
                          <p className="text-xs text-slate-300">{currentShowcase.subtitle}</p>
                        )}
                      </div>
                      {currentShowcase.rating && (
                        <div className="flex shrink-0 items-center gap-1 rounded-lg bg-white/5 px-2 py-1 text-xs font-bold text-[#FFD700]">
                          <Star className="h-3 w-3 fill-[#FFD700]" />
                          <span>{currentShowcase.rating}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3D Lower Metrics & Tour Indicator */}
                <div
                  style={{ transform: 'translateZ(20px)' }}
                  className="mt-3.5 flex items-center justify-between px-2 pt-1"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <div className="flex h-2 w-2 rounded-full bg-[#00E5FF] animate-ping" />
                    {typeof activeTourCount === 'number' && (
                      <span className="font-semibold">
                        {activeTourCount} {heroDict.activeExperiences || 'active experiences live'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
