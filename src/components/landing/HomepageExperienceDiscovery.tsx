'use client';

import { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import type { PublicTourCardData } from '@/components/tours/PublicTourCard';
import type { HomepageCollectionConfig } from '@/types/homepage';
import ExperienceCarousel from './ExperienceCarousel';

interface HomepageExperienceDiscoveryProps {
  tours: PublicTourCardData[];
  collections: HomepageCollectionConfig[];
  verticalShelves?: {
    stays: PublicTourCardData[];
    experiences: PublicTourCardData[];
    transfers: PublicTourCardData[];
  };
}

export default function HomepageExperienceDiscovery({
  tours,
  collections,
  verticalShelves,
}: HomepageExperienceDiscoveryProps) {
  const { language } = useLanguage();

  // Active published tours only
  const activeTours = useMemo(() => {
    return (tours || []).filter(
      (t) =>
        t &&
        t.id &&
        (t.priceAdult !== null || t.adultPrice !== null || t.basePriceUSD !== null || t.basePrice !== null)
    );
  }, [tours]);

  // Render enabled collections in order
  const collectionElements = useMemo(() => {
    const enabledCollections = [...collections]
      .filter((c) => c.enabled)
      .sort((a, b) => a.order - b.order);

    return enabledCollections.map((col) => {
      let filtered: PublicTourCardData[] = [];

      if (col.type === 'featured') {
        filtered = activeTours.filter((t) => t.isFeatured || t.isBestSeller);
        if (filtered.length === 0) {
          // Fallback to top rated
          filtered = [...activeTours].sort((a, b) => (b.ratingAverage || 0) - (a.ratingAverage || 0));
        }
      } else if (col.type === 'destination' && col.targetSlug) {
        filtered = activeTours.filter(
          (t) => t.destination?.slug?.toLowerCase() === col.targetSlug?.toLowerCase()
        );
      } else if (col.type === 'category' && col.targetSlug) {
        filtered = activeTours.filter((t) =>
          t.category?.toLowerCase().includes(col.targetSlug!.toLowerCase())
        );
      } else if (col.type === 'popular') {
        filtered = [...activeTours].sort((a, b) => (b.ratingAverage || 0) - (a.ratingAverage || 0));
      }

      const sliced = filtered.slice(0, col.maxItems || 8);

      // Localized title & subtitle
      const colTitle = col.translations?.[language]?.title || col.title;
      const colSubtitle = col.translations?.[language]?.subtitle || col.subtitle;

      return (
        <ExperienceCarousel
          key={col.id}
          id={col.id}
          title={colTitle}
          subtitle={colSubtitle}
          tours={sliced}
          viewAllLink={col.viewAllLink}
        />
      );
    });
  }, [activeTours, collections, language]);

  // If no tours exist and no vertical shelves, return null gracefully
  const hasShelves = Boolean(
    verticalShelves &&
      (verticalShelves.stays.length > 0 ||
        verticalShelves.experiences.length > 0 ||
        verticalShelves.transfers.length > 0)
  );
  if (activeTours.length === 0 && !hasShelves) {
    return null;
  }

  return (
    <div className="space-y-4 my-6">
      {verticalShelves && verticalShelves.stays.length > 0 && (
        <ExperienceCarousel
          id="vertical-stays"
          title="Stays, Villas & Boutique Resorts"
          subtitle="Handpicked private villas, beachfront apartments & stays booked per night"
          tours={verticalShelves.stays}
          viewAllLink="/tours?vertical=STAY"
        />
      )}
      {verticalShelves && verticalShelves.experiences.length > 0 && (
        <ExperienceCarousel
          id="vertical-experiences"
          title="Top Rated Tours & Experiences"
          subtitle="Instant confirmation excursions, sea cruises & guided adventures"
          tours={verticalShelves.experiences}
          viewAllLink="/tours?vertical=EXPERIENCE"
        />
      )}
      {verticalShelves && verticalShelves.transfers.length > 0 && (
        <ExperienceCarousel
          id="vertical-transfers"
          title="Private Transfers & Local Services"
          subtitle="Direct airport pickups, private drivers & vetted destination concierge"
          tours={verticalShelves.transfers}
          viewAllLink="/tours?vertical=TRANSFER"
        />
      )}
      {collectionElements}
    </div>
  );
}
