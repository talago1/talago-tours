'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles } from 'lucide-react';
import PublicTourCard, { type PublicTourCardData } from '@/components/tours/PublicTourCard';

interface ExperienceCarouselProps {
  id: string;
  title: string;
  subtitle?: string;
  tours: PublicTourCardData[];
  viewAllLink?: string;
  viewAllText?: string;
}

export default function ExperienceCarousel({
  id,
  title,
  subtitle,
  tours,
  viewAllLink,
  viewAllText = 'View all',
}: ExperienceCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  useEffect(() => {
    if (!tours || tours.length === 0) return;
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [tours]);

  // If no eligible tours, hide section cleanly (per visibility rules)
  if (!tours || tours.length === 0) {
    return null;
  }

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <section className="relative py-8 sm:py-12" id={`section-${id}`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-ink tracking-tight flex items-center gap-2">
              <span>{title}</span>
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs sm:text-sm text-ink-muted max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            {viewAllLink && (
              <Link
                href={viewAllLink}
                className="group inline-flex items-center gap-1.5 text-xs font-bold text-ocean hover:opacity-80 transition-opacity"
              >
                <span>{viewAllText}</span>
                <ArrowRight className="h-3.5 w-3.5 rtl-flip transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
              </Link>
            )}

            {/* Desktop Navigation Arrows */}
            <div className="hidden sm:flex items-center gap-1.5 ps-2">
              <button
                onClick={() => scroll('left')}
                disabled={!canScrollLeft}
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-sm transition-all ${
                  canScrollLeft
                    ? 'hover:border-ocean hover:text-ocean active:scale-95'
                    : 'opacity-40 cursor-not-allowed text-ink-muted'
                }`}
                aria-label="Scroll left"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => scroll('right')}
                disabled={!canScrollRight}
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-sm transition-all ${
                  canScrollRight
                    ? 'hover:border-ocean hover:text-ocean active:scale-95'
                    : 'opacity-40 cursor-not-allowed text-ink-muted'
                }`}
                aria-label="Scroll right"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Carousel Track (Scrollbar Hidden) */}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex gap-4 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {tours.map((tour) => (
            <div
              key={tour.id}
              className="w-[285px] sm:w-[320px] md:w-[340px] shrink-0 snap-start"
            >
              <PublicTourCard tour={tour} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
