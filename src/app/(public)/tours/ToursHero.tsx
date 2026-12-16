'use client';

import { useLanguage } from '@/context/LanguageContext';
import type { SystemSettings } from '@/types/settings';
import PageHero from '@/components/public/PageHero';

interface ToursHeroProps {
  totalCount: number;
  banners: SystemSettings['banners'];
}

export default function ToursHero({ totalCount, banners }: ToursHeroProps) {
  const { dict } = useLanguage();

  const badge = banners.toursHeroBadge?.trim() || dict.catalog.pageBadge || 'EXPERIENCES';
  const title = banners.toursHeroTitle?.trim() || dict.catalog.pageTitle || 'Curated Experiences';
  const description = banners.toursHeroDescription?.trim() || dict.catalog.pageDesc;
  const totalLabel =
    totalCount > 0 ? dict.catalog.xAvailable.replace('{total}', String(totalCount)) : undefined;

  return (
    <PageHero
      badge={badge}
      title={title}
      description={description}
      searchAction="/experiences"
      searchParamName="search"
      searchPlaceholder="Search tours, boat trips, safaris, transfers..."
      totalLabel={totalLabel}
      banners={banners}
    />
  );
}
